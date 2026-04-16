"""URL patterns for cars API."""

from django.urls import path
from . import views

urlpatterns = [
    # Public endpoints
    path('', views.car_list, name='car-list'),
    path('<int:pk>/', views.car_detail, name='car-detail'),

    # Owner endpoints
    path('owner/', views.owner_car_list, name='owner-car-list'),
    path('owner/<int:pk>/', views.owner_car_detail, name='owner-car-detail'),
    path('owner/<int:pk>/images/', views.owner_upload_images, name='owner-upload-images'),
    path('owner/<int:pk>/images/<int:image_id>/', views.owner_delete_image, name='owner-delete-image'),

    # Admin endpoints
    path('admin/', views.admin_car_list, name='admin-car-list'),
    path('admin/<int:pk>/', views.admin_car_detail, name='admin-car-detail'),
    path('admin/<int:pk>/approve/', views.admin_approve_car, name='admin-approve-car'),
]
