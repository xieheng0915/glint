"""Post, taxonomy, and comment API views."""
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import CursorPagination
from rest_framework.response import Response

from apps.users.permissions import (
    IsPublicUser,
    PublicUserOrReadOnly,
    is_public_user,
)

from .models import Bookmark, Category, Comment, Like, Post, Tag
from .serializers import (
    CategorySerializer,
    CommentCreateSerializer,
    CommentSerializer,
    DraftPostSerializer,
    ManagedPostSerializer,
    PostDetailSerializer,
    PostListSerializer,
    PostWriteSerializer,
    TagSerializer,
)

class PostCursorPagination(CursorPagination):
    """瀑布流必须用游标分页 - 避免新内容插入导致重复或跳过"""
    page_size = 20
    ordering = '-published_at'
    cursor_query_param = 'cursor'


class DraftCursorPagination(CursorPagination):
    page_size = 20
    ordering = '-updated_at'
    cursor_query_param = 'cursor'


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_public_user(request.user)

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.author == request.user


def set_cover_aspect_ratio(post):
    media = post.cover_media
    if media and media.width and media.height:
        post.cover_aspect_ratio = round(media.width / media.height, 4)
    elif media is None:
        post.cover_aspect_ratio = 1.0
    else:
        post.cover_aspect_ratio = 1.0


def serialize_post_for_status(post, request, status_code=status.HTTP_200_OK):
    serializer_class = DraftPostSerializer if post.status == 'draft' else PostDetailSerializer
    return Response(
        serializer_class(post, context={'request': request}).data,
        status=status_code,
    )


class PostViewSet(viewsets.ModelViewSet):
    pagination_class = PostCursorPagination
    permission_classes = [IsAuthorOrReadOnly]
    lookup_field = 'slug'
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    def get_permissions(self):
        if self.action in {'list', 'retrieve'}:
            return [permissions.AllowAny()]
        if self.action in {'create', 'like', 'bookmark'}:
            return [IsPublicUser()]
        return [IsAuthorOrReadOnly()]

    def get_serializer_class(self):
        if self.action == 'list':
            return PostListSerializer
        if self.action in {'create', 'partial_update'}:
            return PostWriteSerializer
        return PostDetailSerializer

    def get_queryset(self):
        queryset = Post.objects.select_related(
            'author',
            'category',
            'cover_media',
        ).prefetch_related('tags')

        if self.action == 'list':
            return self.filter_list_queryset(queryset.filter(status='published'))

        user = self.request.user
        if is_public_user(user):
            return queryset.filter(Q(status='published') | Q(author=user))
        return queryset.filter(status='published')

    def filter_list_queryset(self, queryset):
        feed = self.request.query_params.get('feed')
        topic = self.request.query_params.get('topic')
        tag = self.request.query_params.get('tag')
        category = self.request.query_params.get('category')

        if feed == 'following':
            user = self.request.user
            if is_public_user(user):
                queryset = queryset.filter(author__followers__follower=user)
            else:
                queryset = queryset.none()
        elif feed == 'saved':
            user = self.request.user
            if is_public_user(user):
                queryset = queryset.filter(bookmarks__user=user)
            else:
                queryset = queryset.none()

        if topic:
            queryset = queryset.filter(
                Q(tags__slug=topic)
                | Q(tags__name__iexact=topic)
                | Q(category__slug=topic)
                | Q(category__name__iexact=topic)
            ).distinct()
        if tag:
            queryset = queryset.filter(Q(tags__slug=tag) | Q(tags__name__iexact=tag))
        if category:
            queryset = queryset.filter(
                Q(category__slug=category) | Q(category__name__iexact=category)
            )

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        post = serializer.save(author=request.user)
        if post.status == 'published':
            post.published_at = timezone.now()
        else:
            post.autosaved_at = timezone.now()
        set_cover_aspect_ratio(post)
        post.save(
            update_fields=[
                'published_at',
                'autosaved_at',
                'cover_aspect_ratio',
                'updated_at',
            ]
        )

        headers = self.get_success_headers(serializer.data)
        response = serialize_post_for_status(post, request, status.HTTP_201_CREATED)
        for key, value in headers.items():
            response[key] = value
        return response

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        post = serializer.save()

        update_fields = ['updated_at']
        if post.status == 'published' and post.published_at is None:
            post.published_at = timezone.now()
            update_fields.append('published_at')
        if post.status == 'draft':
            post.autosaved_at = timezone.now()
            update_fields.append('autosaved_at')

        previous_ratio = post.cover_aspect_ratio
        set_cover_aspect_ratio(post)
        if post.cover_aspect_ratio != previous_ratio:
            update_fields.append('cover_aspect_ratio')

        post.save(update_fields=update_fields)
        return serialize_post_for_status(post, request)

    def destroy(self, request, *args, **kwargs):
        post = self.get_object()
        post.status = 'archived'
        post.save(update_fields=['status', 'updated_at'])
        return Response(status=status.HTTP_204_NO_CONTENT)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        viewer = request.user
        is_author_view = viewer.is_authenticated and viewer.pk == instance.author_id
        if instance.status == 'published' and not is_author_view:
            Post.objects.filter(pk=instance.pk).update(view_count=F('view_count') + 1)
            instance.refresh_from_db(fields=['view_count'])

        serializer_class = (
            DraftPostSerializer if instance.status == 'draft' else PostDetailSerializer
        )
        serializer = serializer_class(instance, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsPublicUser])
    def publish(self, request, slug=None):
        post = self.get_object()
        post.status = 'published'
        if post.published_at is None:
            post.published_at = timezone.now()
        post.save(update_fields=['status', 'published_at', 'updated_at'])
        return Response(PostDetailSerializer(post, context={'request': request}).data)

    @action(detail=True, methods=['post'], permission_classes=[IsPublicUser])
    def archive(self, request, slug=None):
        post = self.get_object()
        post.status = 'archived'
        post.save(update_fields=['status', 'updated_at'])
        return Response(PostDetailSerializer(post, context={'request': request}).data)

    @action(detail=True, methods=['post'], permission_classes=[IsPublicUser])
    def like(self, request, slug=None):
        """Toggle like for a published post."""
        post = self.get_object()
        if post.status != 'published':
            return Response(
                {'detail': 'Only published posts can be liked.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        like, created = Like.objects.get_or_create(user=request.user, post=post)
        if created:
            liked = True
            Post.objects.filter(pk=post.pk).update(like_count=F('like_count') + 1)
        else:
            liked = False
            like.delete()
            Post.objects.filter(pk=post.pk, like_count__gt=0).update(
                like_count=F('like_count') - 1
            )

        post.refresh_from_db(fields=['like_count'])
        return Response({'liked': liked, 'like_count': post.like_count})

    @action(detail=True, methods=['post'], permission_classes=[IsPublicUser])
    def bookmark(self, request, slug=None):
        """Toggle bookmark for a published post."""
        post = self.get_object()
        if post.status != 'published':
            return Response(
                {'detail': 'Only published posts can be bookmarked.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        bookmark, created = Bookmark.objects.get_or_create(
            user=request.user,
            post=post,
        )
        if created:
            bookmarked = True
        else:
            bookmarked = False
            bookmark.delete()

        return Response(
            {
                'bookmarked': bookmarked,
                'bookmark_count': post.bookmarks.count(),
            }
        )


class MyDraftsView(generics.ListAPIView):
    serializer_class = DraftPostSerializer
    permission_classes = [IsPublicUser]
    pagination_class = DraftCursorPagination

    def get_queryset(self):
        return (
            Post.objects.filter(author=self.request.user, status='draft')
            .select_related('author', 'category', 'cover_media')
            .prefetch_related('tags')
        )


class MyPostsView(generics.ListAPIView):
    serializer_class = ManagedPostSerializer
    permission_classes = [IsPublicUser]
    pagination_class = DraftCursorPagination

    def get_queryset(self):
        queryset = (
            Post.objects.filter(author=self.request.user)
            .select_related('author', 'category', 'cover_media')
            .prefetch_related('tags')
        )
        requested_status = self.request.query_params.get('status')
        if requested_status in {'published', 'draft', 'archived'}:
            queryset = queryset.filter(status=requested_status)
        return queryset


class CommentCursorPagination(CursorPagination):
    page_size = 20
    ordering = '-created_at'
    cursor_query_param = 'cursor'


class CommentListCreateView(generics.ListCreateAPIView):
    permission_classes = [PublicUserOrReadOnly]
    pagination_class = CommentCursorPagination

    def get_post(self):
        return get_object_or_404(Post, slug=self.kwargs['slug'], status='published')

    def get_queryset(self):
        post = self.get_post()
        return (
            Comment.objects.filter(post=post, parent__isnull=True)
            .select_related('author')
            .prefetch_related('replies__author')
        )

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CommentCreateSerializer
        return CommentSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['post'] = self.get_post()
        return context

    def create(self, request, *args, **kwargs):
        post = self.get_post()
        serializer = self.get_serializer(
            data=request.data,
            context={'request': request, 'post': post},
        )
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(post=post, author=request.user)
        return Response(
            CommentSerializer(comment, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = None


class TagListView(generics.ListAPIView):
    serializer_class = TagSerializer
    pagination_class = None

    def get_queryset(self):
        return Tag.objects.order_by('name')


class CategoryPostsView(generics.ListAPIView):
    serializer_class = PostListSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = PostCursorPagination

    def get_queryset(self):
        category = get_object_or_404(Category, slug=self.kwargs['slug'])
        return (
            Post.objects.filter(category=category, status='published')
            .select_related('author', 'category', 'cover_media')
            .prefetch_related('tags')
        )


class TagPostsView(generics.ListAPIView):
    serializer_class = PostListSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = PostCursorPagination

    def get_queryset(self):
        tag = get_object_or_404(Tag, slug=self.kwargs['slug'])
        return (
            Post.objects.filter(tags=tag, status='published')
            .select_related('author', 'category', 'cover_media')
            .prefetch_related('tags')
        )
