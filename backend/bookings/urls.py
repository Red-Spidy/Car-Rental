"""URL patterns for bookings API."""

from django.urls import path
from . import views

urlpatterns = [
    path('', views.booking_list, name='booking-list'),
    path('<str:booking_id>/', views.booking_detail, name='booking-detail'),
    path('<str:booking_id>/cancel/', views.cancel_booking, name='cancel-booking'),
]
