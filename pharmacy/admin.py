from datetime import date, timedelta
from django.contrib import admin
from django.db import transaction
from django.db.models import F
# Register your models here.
from .models import Medicine, StockReceipt, StockMovement

class StockStatusFilter(admin.SimpleListFilter):
    title = 'Stock Status'
    parameter_name = 'stock_status'

    def lookups(self, request, model_admin):
        return (
            ('low', 'Low Stock'),
            ('sufficient', 'Sufficient Stock'),
        )

    def queryset(self, request, queryset):
        if self.value() == 'low':
            return queryset.filter(quantity__lte=10)

        if self.value() == 'sufficient':
            return queryset.filter(quantity__gt=10)

class ExpiryStatusFilter(admin.SimpleListFilter):
    title = 'Expiry Status'
    parameter_name = 'expiry_status'

    def lookups(self, request, model_admin):
        return (
            ('expired', 'Expired'),
            ('soon', 'Expiring Soon'),
            ('safe', 'Not Expiring Soon'),
        )

    def queryset(self, request, queryset):
        today = date.today()
        thirty_days = today + timedelta(days=30)

        if self.value() == 'expired':
            return queryset.filter(expiry_date__lt=today)

        if self.value() == 'soon':
            return queryset.filter(
                expiry_date__gte=today,
                expiry_date__lte=thirty_days
            )

        if self.value() == 'safe':
            return queryset.filter(expiry_date__gt=thirty_days)

@admin.register(Medicine)
class MedicineAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'category',
        'selling_price',
        'quantity',
        'stock_status',
        'expiry_date',
        'expiry_status',
    )
    list_filter = (
        'category',
        StockStatusFilter,
        ExpiryStatusFilter
        )
    search_fields = ('name', 'manufacturer', 'batch_number')

    @admin.display(description='Stock Status')
    def stock_status(self, obj):
        if obj.is_low_stock:
            return "Low Stock"
        return "Sufficient Stock"

@admin.register(StockReceipt)
class StockReceiptAdmin(admin.ModelAdmin):
    list_display = (
        'medicine',
        'batch_number',
        'quantity_received',
        'purchase_price',
        'expiry_date',
        'received_at',
    )

    list_filter = ('expiry_date',)
    search_fields = ('medicine__name', 'batch_number')

    def save_model(self, request, obj, form, change):
        with transaction.atomic():
            super().save_model(request, obj, form, change)

            if not change:
                Medicine.objects.filter(pk=obj.medicine_id).update(
                    quantity=F('quantity') + obj.quantity_received
                )
                StockMovement.objects.create(
                    medicine=obj.medicine,
                    movement_type='RECEIVED',
                    quantity=obj.quantity_received,
                    notes=f"Stock received. Batch: {obj.batch_number}"
                )

    def has_change_permission(self, request, obj=None):
        return obj is None

    def has_delete_permission(self, request, obj=None):
        return False

@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = (
        'medicine',
        'movement_type',
        'quantity',
        'created_at',
    )

    list_filter = ('movement_type', 'created_at')

    search_fields = ('medicine__name', 'notes')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False