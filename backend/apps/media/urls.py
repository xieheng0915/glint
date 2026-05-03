"""Media URL routes"""
from django.urls import path
from . import views

urlpatterns = [
    path('upload/init/', views.InitiateUploadView.as_view(), name='upload-init'),
    path(
        'upload/local/<uuid:pk>/',
        views.LocalUploadView.as_view(),
        name='upload-local',
    ),
    path('upload/complete/', views.CompleteUploadView.as_view(), name='upload-complete'),
    path('<uuid:pk>/', views.MediaDetailView.as_view(), name='media-detail'),
]
