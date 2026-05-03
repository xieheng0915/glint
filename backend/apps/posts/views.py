"""Post views - 瀑布流游标分页"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.pagination import CursorPagination
from django.db.models import F
from django.utils import timezone

from .models import Post, Category, Tag, Like
from .serializers import (
    PostListSerializer,
    PostDetailSerializer,
    CategorySerializer,
    TagSerializer,
)


class PostCursorPagination(CursorPagination):
    """瀑布流必须用游标分页 - 避免新内容插入导致重复或跳过"""
    page_size = 20
    ordering = '-published_at'
    cursor_query_param = 'cursor'


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.author == request.user


class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.filter(status='published').select_related(
        'author', 'category'
    ).prefetch_related('tags')
    pagination_class = PostCursorPagination
    permission_classes = [IsAuthorOrReadOnly]
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action == 'list':
            return PostListSerializer
        return PostDetailSerializer

    def perform_create(self, serializer):
        serializer.save(
            author=self.request.user,
            published_at=timezone.now() if serializer.validated_data.get('status') == 'published' else None,
        )

    def retrieve(self, request, *args, **kwargs):
        # 浏览量自增 (用 F() 避免竞态)
        instance = self.get_object()
        Post.objects.filter(pk=instance.pk).update(view_count=F('view_count') + 1)
        instance.refresh_from_db(fields=['view_count'])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def like(self, request, slug=None):
        """点赞 / 取消点赞"""
        post = self.get_object()
        like, created = Like.objects.get_or_create(user=request.user, post=post)
        if not created:
            like.delete()
            Post.objects.filter(pk=post.pk).update(like_count=F('like_count') - 1)
            return Response({'liked': False})

        Post.objects.filter(pk=post.pk).update(like_count=F('like_count') + 1)
        return Response({'liked': True}, status=status.HTTP_201_CREATED)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = None


class TagViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    pagination_class = None
