"""Generated content URL routes."""
from django.urls import path

from . import views

urlpatterns = [
    path('generate/', views.GenerateContentView.as_view(), name='generate-content'),
    path('generations/', views.GeneratedContentListView.as_view(), name='generated-content-list'),
    path(
        'generations/<uuid:id>/',
        views.GeneratedContentDetailView.as_view(),
        name='generated-content-detail',
    ),
]
