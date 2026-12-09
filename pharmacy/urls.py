from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from .api_views import (MedicineViewSet,CustomerViewSet,SaleViewSet,SaleItemViewSet,StockReceiptViewSet,StockMovementViewSet)

router = DefaultRouter()

router.register('medicines', MedicineViewSet)
router.register('customers', CustomerViewSet)
router.register('sales', SaleViewSet)
router.register('sale-items', SaleItemViewSet)
router.register(r'stock-receipts', StockReceiptViewSet)
router.register(r'stock-movements', StockMovementViewSet)

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('medicines/', views.medicine_list, name='medicine_list'),
    path('medicines/add/', views.add_medicine, name='add_medicine'),
    path('api/', include(router.urls)),
]