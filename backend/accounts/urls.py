"""URL patterns for accounts API."""

from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    path('register/', views.register_view, name='register'),
    path('login/', views.login_view, name='login'),
    path('profile/', views.profile_view, name='profile'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Admin user management
    path('admin/users/', views.admin_user_list, name='admin-user-list'),
    path('admin/users/<int:pk>/', views.admin_user_update, name='admin-user-update'),
]
