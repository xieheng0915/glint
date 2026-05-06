"""Posts URL routes"""
from django.urls import path

from . import views

post_list = views.PostViewSet.as_view({'get': 'list', 'post': 'create'})
post_detail = views.PostViewSet.as_view(
    {'get': 'retrieve', 'patch': 'partial_update', 'delete': 'destroy'}
)
post_publish = views.PostViewSet.as_view({'post': 'publish'})
post_archive = views.PostViewSet.as_view({'post': 'archive'})
post_like = views.PostViewSet.as_view({'post': 'like'})
post_bookmark = views.PostViewSet.as_view({'post': 'bookmark'})

urlpatterns = [
    path('', post_list, name='post-list'),
    path('<slug:slug>/comments/', views.CommentListCreateView.as_view(), name='post-comments'),
    path('<slug:slug>/publish/', post_publish, name='post-publish'),
    path('<slug:slug>/archive/', post_archive, name='post-archive'),
    path('<slug:slug>/like/', post_like, name='post-like'),
    path('<slug:slug>/bookmark/', post_bookmark, name='post-bookmark'),
    path('<slug:slug>/', post_detail, name='post-detail'),
]
