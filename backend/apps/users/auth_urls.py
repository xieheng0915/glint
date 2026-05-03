"""Authentication URL routes."""
from django.urls import path

from . import views

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='auth-register'),
    path('token/', views.PublicTokenObtainPairView.as_view(), name='token-obtain-pair'),
    path('token/refresh/', views.PublicTokenRefreshView.as_view(), name='token-refresh'),
    path('me/', views.CurrentUserView.as_view(), name='auth-me'),
]
