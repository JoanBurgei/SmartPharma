from django.shortcuts import render, redirect
from django.db.models import Sum
from django.utils import timezone
from .models import Medicine
from .forms import MedicineForm

# Create your views here.

def dashboard(request):
    total_medicines = Medicine.objects.count()

    total_stock = Medicine.objects.aggregate(
        total=Sum('quantity')
    )['total'] or 0

    low_stock = Medicine.objects.filter(
        quantity__lte=10
    ).count()

    expired_medicines = Medicine.objects.filter(
        expiry_date__lt=timezone.localdate()
    ).count()

    context = {
        'total_medicines': total_medicines,
        'total_stock': total_stock,
        'low_stock': low_stock,
        'expired_medicines': expired_medicines,
    }

    return render(request, 'pharmacy/dashboard.html', context)

def medicine_list(request):
    search_query = request.GET.get('search', '')
    stock_filter = request.GET.get('stock', '')
    
    medicines = Medicine.objects.all()

    if search_query:
        medicines = medicines.filter(name__icontains=search_query)

    if stock_filter == 'low':
        medicines = medicines.filter(quantity__lte=10)

    context = {
        'medicines': medicines,
        'search_query': search_query,
        'stock_filter': stock_filter,
    }

    return render(request, 'pharmacy/medicine_list.html', context)


def add_medicine(request):

    if request.method == 'POST':
        form = MedicineForm(request.POST)
        if form.is_valid():
            form.save()
            return redirect('medicine_list')
    else:
        form = MedicineForm()
    return render(request, 'pharmacy/add_medicine.html', {
        'form': form
    })
