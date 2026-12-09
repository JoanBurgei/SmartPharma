from rest_framework import serializers
from .models import (Medicine,Customer,Sale,SaleItem,StockReceipt,StockMovement)
from django.db import transaction
from .models import StockMovement   


class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = '__all__'

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = '__all__'


class SaleItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = SaleItem
        fields = '__all__'

class SaleSerializer(serializers.ModelSerializer):

    items = SaleItemSerializer(many=True, read_only=True)

    class Meta:
        model = Sale
        fields = '__all__'


class SaleCreateItemSerializer(serializers.Serializer):
    medicine = serializers.PrimaryKeyRelatedField(
        queryset=Medicine.objects.all()
    )
    quantity = serializers.IntegerField(min_value=1)


class SaleCreateSerializer(serializers.ModelSerializer):
    items = SaleCreateItemSerializer(many=True)

    class Meta:
        model = Sale
        fields = [
            'id',
            'customer',
            'payment_method',
            'payment_status',
            'total_amount',
            'items',
  ] 
    read_only_fields = ['total_amount', 'payment_status']

    def validate_items(self, items):
        medicine_ids = [item['medicine'].id for item in items]

        if len(medicine_ids) != len(set(medicine_ids)):
            raise serializers.ValidationError(
                "Do not add the same medicine twice. Combine its quantity."
            )

        if not items:
            raise serializers.ValidationError(
                "A sale must contain at least one medicine."
            )

        return items

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        payment_method = validated_data['payment_method']

        # Cash is treated as paid for this checkout.
        # M-Pesa remains pending until payment is confirmed.
        payment_status = (
            'PAID' if payment_method == 'CASH' else 'PENDING'
        )

        locked_items = []

        for item in items_data:
            medicine = Medicine.objects.select_for_update().get(
                pk=item['medicine'].pk
            )
            quantity = item['quantity']

            if payment_status == 'PAID' and medicine.quantity < quantity:
                raise serializers.ValidationError(
                    f"Insufficient stock for {medicine.name}. "
                    f"Available: {medicine.quantity}"
                )

            locked_items.append((medicine, quantity))

        total = sum(
            medicine.selling_price * quantity
            for medicine, quantity in locked_items
        )

        sale = Sale.objects.create(
            **validated_data,
            total_amount=total,
            payment_status=payment_status
        )

        for medicine, quantity in locked_items:
            SaleItem.objects.create(
                sale=sale,
                medicine=medicine,
                quantity=quantity,
                unit_price=medicine.selling_price
            )

            if payment_status == 'PAID':
                medicine.quantity -= quantity
                medicine.save(update_fields=['quantity'])

                StockMovement.objects.create(
                    medicine=medicine,
                    movement_type='SOLD',
                    quantity=quantity,
                    notes=f'Sale #{sale.id}'
                )

        return sale

class StockReceiptSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockReceipt
        fields = '__all__'
        read_only_fields = ['received_at']


class StockMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockMovement
        fields = '__all__'
