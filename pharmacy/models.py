from django.db import models
from datetime import date

# Create your models here.
class Medicine(models.Model):
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100)
    manufacturer = models.CharField(max_length=150)
    batch_number = models.CharField(max_length=100)
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=0)
    expiry_date = models.DateField()
    # expiry_status = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return self.name

    @property
    def is_low_stock(self):
        return self.quantity < 10


    @property
    def expiry_status(self):    
        days_remaining = (self.expiry_date - date.today()).days
        if days_remaining < 0:
            return "Expired"
        elif days_remaining <= 30:
            return "Expiring Soon"
        return "Not Expiring Soon"

class StockReceipt(models.Model):
    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE,
        related_name='stock_receipts'
    )
    batch_number = models.CharField(max_length=100)
    quantity_received = models.PositiveIntegerField()
    purchase_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )
    expiry_date = models.DateField()
    received_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.medicine.name} - {self.batch_number}"

class StockMovement(models.Model):

    MOVEMENT_TYPES = [
        ('RECEIVED', 'Stock Received'),
        ('SOLD', 'Stock Sold'),
        ('ADJUSTED', 'Stock Adjusted'),
    ]

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE,
        related_name='stock_movements'
    )

    movement_type = models.CharField(
        max_length=20,
        choices=MOVEMENT_TYPES
    )

    quantity = models.PositiveIntegerField()

    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.medicine.name} - {self.get_movement_type_display()}"


class Customer(models.Model):
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Sale(models.Model):
    PAYMENT_METHODS = [
        ('CASH', 'Cash'),
        ('MPESA', 'M-Pesa'),
    ]

    PAYMENT_STATUSES = [
        ('PENDING', 'Pending'),
        ('PAID', 'Paid'),
        ('FAILED', 'Failed'),
    ]

    customer = models.ForeignKey(
        Customer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHODS,
        default='CASH'
    )

    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUSES,
        default='PENDING'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Sale #{self.id}"

    mpesa_checkout_request_id = models.CharField(
    max_length=100,
    null=True,
    blank=True,
    unique=True
)

mpesa_merchant_request_id = models.CharField(
    max_length=100,
    null=True,
    blank=True
)

mpesa_receipt_number = models.CharField(
    max_length=50,
    null=True,
    blank=True,
    unique=True
)

mpesa_phone_number = models.CharField(
    max_length=15,
    null=True,
    blank=True
)


class SaleItem(models.Model):

    sale = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name='items'
    )

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.PROTECT
    )

    quantity = models.PositiveIntegerField()

    unit_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    @property
    def subtotal(self):
        return self.quantity * self.unit_price

    def __str__(self):
        return f"{self.medicine.name} - {self.quantity}"
    