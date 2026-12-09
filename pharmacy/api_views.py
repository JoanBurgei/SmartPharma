from .models import StockReceipt
from django.db import transaction
from rest_framework.exceptions import ValidationError
from rest_framework import viewsets
from .models import StockMovement
from .models import Medicine, Customer, Sale, SaleItem
from .serializers import (MedicineSerializer,CustomerSerializer,SaleSerializer,SaleItemSerializer,SaleCreateSerializer,
                          StockReceiptSerializer,
                          StockMovementSerializer)

class MedicineViewSet(viewsets.ModelViewSet):
    queryset = Medicine.objects.all()
    serializer_class = MedicineSerializer

class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.all().order_by('-created_at')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return SaleCreateSerializer

        return SaleSerializer


class SaleItemViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SaleItem.objects.all()
    serializer_class = SaleItemSerializer

    http_method_names = ['get', 'post', 'head', 'options']

    @transaction.atomic
    def perform_create(self, serializer):
        sale = serializer.validated_data['sale']
        medicine = serializer.validated_data['medicine']
        quantity = serializer.validated_data['quantity']

        if sale.payment_status != 'PAID':
            raise ValidationError(
                "The sale must be paid before stock is deducted."
            )

        if quantity <= 0:
            raise ValidationError(
                "Quantity must be greater than zero."
            )

        medicine = Medicine.objects.select_for_update().get(
            pk=medicine.pk
        )

        if medicine.quantity < quantity:
            raise ValidationError(
                f"Insufficient stock. Available quantity: {medicine.quantity}"
            )

        medicine.quantity -= quantity
        medicine.save(update_fields=['quantity'])

        serializer.save()

        StockMovement.objects.create(
            medicine=medicine,
            movement_type='SOLD',
            quantity=quantity,
            notes=f'Sale #{sale.id}'
        )
class StockReceiptViewSet(viewsets.ModelViewSet):
    queryset = StockReceipt.objects.all().order_by('-received_at')
    serializer_class = StockReceiptSerializer

    @transaction.atomic
    def perform_create(self, serializer):
        receipt = serializer.save()

        medicine = Medicine.objects.select_for_update().get(
            pk=receipt.medicine_id
        )
        medicine.quantity += receipt.quantity_received
        medicine.save(update_fields=['quantity'])

        StockMovement.objects.create(
            medicine=medicine,
            movement_type='RECEIVED',
            quantity=receipt.quantity_received,
            notes=f"Stock received. Batch: {receipt.batch_number}"
        )

class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.all().order_by('-created_at')
    serializer_class = StockMovementSerializer        
