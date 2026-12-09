from django.urls import path
from . import views

urlpatterns = [
    path("callback/", views.mpesa_callback, name="mpesa_callback"),

    path(
        "stk-push/<int:sale_id>/",
        views.initiate_payment,
        name="initiate_payment"
    ),
]