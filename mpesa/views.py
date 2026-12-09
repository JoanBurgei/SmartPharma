from django.shortcuts import render
# Create your views here.
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from pharmacy.models import Sale, StockMovement
from django.conf import settings
from django.shortcuts import get_object_or_404
from decimal import Decimal
from .services import initiate_stk_push

@csrf_exempt
@require_POST
def mpesa_callback(request):
    try:
        data = json.loads(request.body)

        callback = data["Body"]["stkCallback"]

        checkout_id = callback["CheckoutRequestID"]
        result_code = callback["ResultCode"]

        sale = Sale.objects.get(
            mpesa_checkout_request_id=checkout_id
        )

        if sale.payment_status in ["PAID", "FAILED"]:
            return JsonResponse({"ResultCode": 0, "ResultDesc": "Already processed"})

        if result_code == 0:
            metadata_items = callback["CallbackMetadata"]["Item"]

            metadata = {
                item["Name"]: item.get("Value")
                for item in metadata_items
            }

            receipt = metadata.get("MpesaReceiptNumber")
            amount_paid = metadata.get("Amount")

            if not receipt or amount_paid is None:
                return JsonResponse(
                    {"ResultCode": 0, "ResultDesc": "Callback received"}
                )

            if float(amount_paid) != float(sale.total_amount):
                return JsonResponse(
                    {"ResultCode": 0, "ResultDesc": "Payment amount mismatch"}
                )

            from django.db import transaction

            with transaction.atomic():
                sale = Sale.objects.select_for_update().get(pk=sale.pk)

                if sale.payment_status != "PAID":
                    for item in sale.items.select_related("medicine"):
                        medicine = item.medicine.__class__.objects.select_for_update().get(
                            pk=item.medicine_id
                        )

                        if medicine.quantity < item.quantity:
                            raise ValueError(
                                f"Insufficient stock for {medicine.name}"
                            )

                        medicine.quantity -= item.quantity
                        medicine.save(update_fields=["quantity"])

                        StockMovement.objects.create(
                            medicine=medicine,
                            movement_type="SOLD",
                            quantity=item.quantity,
                            notes=f"M-Pesa Sale #{sale.id}"
                        )

                    sale.payment_status = "PAID"
                    sale.mpesa_receipt_number = receipt
                    sale.save(
                        update_fields=[
                            "payment_status",
                            "mpesa_receipt_number"
                        ]
                    )

        else:
            sale.payment_status = "FAILED"
            sale.save(update_fields=["payment_status"])

        return JsonResponse(
            {"ResultCode": 0, "ResultDesc": "Callback processed"}
        )

    except Sale.DoesNotExist:
        return JsonResponse(
            {"ResultCode": 0, "ResultDesc": "Sale not found"}
        )

    except Exception:
        return JsonResponse(
            {"ResultCode": 0, "ResultDesc": "Callback received"}
        )

@csrf_exempt
@require_POST
def initiate_payment(request, sale_id):
    try:
        data = json.loads(request.body)
        phone_number = data.get("phone_number")

        sale = get_object_or_404(Sale, id=sale_id)

        if sale.payment_method != "MPESA":
            return JsonResponse(
                {"error": "This sale is not an M-Pesa sale."},
                status=400
            )

        if sale.payment_status != "PENDING":
            return JsonResponse(
                {"error": "This sale is not pending."},
                status=400
            )

        if sale.mpesa_checkout_request_id:
            return JsonResponse(
                {"error": "An M-Pesa request already exists for this sale."},
                status=400
            )

        amount = Decimal(sale.total_amount)

        if amount <= 0 or amount != amount.to_integral_value():
            return JsonResponse(
                {"error": "Sale amount must be a positive whole number."},
                status=400
            )

        callback_url = settings.MPESA_CALLBACK_URL

        response = initiate_stk_push(
            phone_number=phone_number,
            amount=int(amount),
            account_reference=f"SALE-{sale.id}",
            callback_url=callback_url
        )

        if response.get("ResponseCode") != "0":
            return JsonResponse(response, status=400)

        sale.mpesa_checkout_request_id = response.get(
            "CheckoutRequestID"
        )
        sale.mpesa_merchant_request_id = response.get(
            "MerchantRequestID"
        )
        sale.mpesa_phone_number = phone_number

        sale.save(update_fields=[
            "mpesa_checkout_request_id",
            "mpesa_merchant_request_id",
            "mpesa_phone_number"
        ])

        return JsonResponse(response)

    except Sale.DoesNotExist:
        return JsonResponse({"error": "Sale not found."}, status=404)

    except Exception as error:
        return JsonResponse({"error": str(error)}, status=400)    