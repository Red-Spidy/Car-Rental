"""URL patterns for payments API."""

from django.urls import path
from . import views

urlpatterns = [
    path('process/', views.process_payment, name='process-payment'),
    path('status/<str:booking_id>/', views.payment_status, name='payment-status'),
]
