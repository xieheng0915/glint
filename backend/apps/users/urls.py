"""Public user URL routes."""
from django.urls import path

from . import views

urlpatterns = [
    path('<str:username>/', views.UserProfileView.as_view(), name='user-profile'),
    path('<str:username>/posts/', views.UserPostsView.as_view(), name='user-posts'),
    path('<str:username>/follow/', views.FollowToggleView.as_view(), name='user-follow'),
]
