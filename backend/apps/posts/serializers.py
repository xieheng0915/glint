"""Post, taxonomy, and comment serializers."""
import re

from django.core.files.storage import default_storage
from rest_framework import serializers

from apps.media.models import Media
from apps.users.serializers import AuthorMiniSerializer

from .models import Category, Comment, Post, Tag


IMAGE_MARKDOWN_RE = re.compile(
    r'^\s*!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)(?:\{[^}]*\})?\s*$'
)
COMPOSE_MODE_RE = re.compile(
    r'^\s*<!--\s*glint:compose-mode=(media|text)\s*-->\s*$',
    re.IGNORECASE,
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug']


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'slug']


def build_storage_url(request, value):
    if not value:
        return None

    url = value
    if not url.startswith(('http://', 'https://', '/')):
        try:
            url = default_storage.url(value)
        except Exception:
            url = value

    return url


def get_first_content_image_url(content):
    if not content:
        return None

    for line in content.splitlines():
        match = IMAGE_MARKDOWN_RE.match(line)
        if match:
            return match.group(1)

    return None


def get_persisted_compose_mode(content):
    if not content:
        return None

    for line in content.splitlines():
        match = COMPOSE_MODE_RE.match(line)
        if match:
            return match.group(1).lower()

    return None


class PostListSerializer(serializers.ModelSerializer):
    """瀑布流列表用的精简版"""
    author = AuthorMiniSerializer(read_only=True)
    category = CategorySerializer(read_only=True)
    cover_image = serializers.SerializerMethodField()
    cover_media_type = serializers.CharField(
        source='cover_media.media_type',
        read_only=True,
        allow_null=True,
    )
    liked_by_me = serializers.SerializerMethodField()
    bookmarked_by_me = serializers.SerializerMethodField()
    bookmark_count = serializers.IntegerField(source='bookmarks.count', read_only=True)

    class Meta:
        model = Post
        fields = [
            'id', 'title', 'slug', 'excerpt',
            'cover_image', 'cover_media_type', 'cover_aspect_ratio',
            'author', 'category',
            'view_count', 'like_count', 'bookmark_count',
            'liked_by_me', 'bookmarked_by_me',
            'published_at',
        ]

    def get_cover_image(self, obj):
        return get_post_cover_url(obj, self.context.get('request'))

    def get_liked_by_me(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()

    def get_bookmarked_by_me(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.bookmarks.filter(user=request.user).exists()


class PostDetailSerializer(serializers.ModelSerializer):
    """详情页用的完整版"""
    author = AuthorMiniSerializer(read_only=True)
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    cover_image = serializers.SerializerMethodField()
    cover_media_id = serializers.UUIDField(
        source='cover_media.id',
        read_only=True,
        allow_null=True,
    )
    cover_media_type = serializers.CharField(
        source='cover_media.media_type',
        read_only=True,
        allow_null=True,
    )
    liked_by_me = serializers.SerializerMethodField()
    bookmarked_by_me = serializers.SerializerMethodField()
    bookmark_count = serializers.IntegerField(source='bookmarks.count', read_only=True)

    class Meta:
        model = Post
        fields = [
            'id', 'title', 'slug', 'content', 'excerpt',
            'cover_image', 'cover_media_id', 'cover_media_type', 'cover_aspect_ratio',
            'author', 'category', 'tags',
            'status', 'view_count', 'like_count', 'bookmark_count',
            'created_at', 'updated_at', 'published_at',
            'liked_by_me', 'bookmarked_by_me',
        ]
        read_only_fields = ['view_count', 'like_count', 'slug']

    def get_cover_image(self, obj):
        return get_post_cover_url(obj, self.context.get('request'))

    def get_liked_by_me(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(user=request.user).exists()

    def get_bookmarked_by_me(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.bookmarks.filter(user=request.user).exists()


class DraftPostSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    cover_image = serializers.SerializerMethodField()
    cover_media_id = serializers.UUIDField(
        source='cover_media.id',
        read_only=True,
        allow_null=True,
    )
    cover_media_type = serializers.CharField(
        source='cover_media.media_type',
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = Post
        fields = [
            'id',
            'slug',
            'title',
            'content',
            'excerpt',
            'cover_image',
            'cover_media_id',
            'cover_media_type',
            'cover_aspect_ratio',
            'category',
            'tags',
            'status',
            'autosaved_at',
            'created_at',
            'updated_at',
        ]

    def get_cover_image(self, obj):
        return get_post_cover_url(obj, self.context.get('request'))


class ManagedPostSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    cover_image = serializers.SerializerMethodField()
    cover_media_id = serializers.UUIDField(
        source='cover_media.id',
        read_only=True,
        allow_null=True,
    )
    cover_media_type = serializers.CharField(
        source='cover_media.media_type',
        read_only=True,
        allow_null=True,
    )
    bookmark_count = serializers.IntegerField(source='bookmarks.count', read_only=True)

    class Meta:
        model = Post
        fields = [
            'id',
            'slug',
            'title',
            'content',
            'excerpt',
            'cover_image',
            'cover_media_id',
            'cover_media_type',
            'cover_aspect_ratio',
            'category',
            'tags',
            'status',
            'view_count',
            'like_count',
            'bookmark_count',
            'autosaved_at',
            'created_at',
            'updated_at',
            'published_at',
        ]

    def get_cover_image(self, obj):
        return get_post_cover_url(obj, self.context.get('request'))


class PostWriteSerializer(serializers.ModelSerializer):
    cover_media_id = serializers.PrimaryKeyRelatedField(
        source='cover_media',
        queryset=Media.objects.all(),
        required=False,
        allow_null=True,
    )
    category_id = serializers.PrimaryKeyRelatedField(
        source='category',
        queryset=Category.objects.all(),
        required=False,
        allow_null=True,
    )
    tag_ids = serializers.PrimaryKeyRelatedField(
        source='tags',
        queryset=Tag.objects.all(),
        many=True,
        required=False,
    )
    status = serializers.ChoiceField(choices=['draft', 'published'], required=False)

    class Meta:
        model = Post
        fields = [
            'title',
            'content',
            'excerpt',
            'cover_media_id',
            'category_id',
            'tag_ids',
            'status',
        ]
        extra_kwargs = {
            'title': {'required': True},
            'content': {'required': True, 'allow_blank': True},
            'excerpt': {'required': False, 'allow_blank': True},
        }

    def validate_cover_media_id(self, value):
        request = self.context.get('request')
        if value is None or not request:
            return value
        if value.owner_id != request.user.id:
            raise serializers.ValidationError('Cover media must belong to the current user.')
        if value.media_type not in {'image', 'video'}:
            raise serializers.ValidationError('Cover media must be an image or video.')
        return value

    def validate(self, attrs):
        if self.instance is None:
            attrs.setdefault('status', 'draft')
        return attrs


class CommentCreateSerializer(serializers.ModelSerializer):
    parent = serializers.PrimaryKeyRelatedField(
        queryset=Comment.objects.all(),
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Comment
        fields = ['content', 'parent']

    def validate_parent(self, value):
        post = self.context['post']
        if value is not None and value.post_id != post.id:
            raise serializers.ValidationError('Parent comment must belong to this post.')
        return value


class CommentSerializer(serializers.ModelSerializer):
    author = AuthorMiniSerializer(read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ['id', 'content', 'author', 'parent', 'replies', 'created_at']

    def get_replies(self, obj):
        if obj.parent is None:
            return CommentSerializer(
                obj.replies.select_related('author').all()[:5],
                many=True,
                context=self.context,
            ).data
        return []


def get_post_cover_url(post, request):
    if post.cover_media_id:
        media = post.cover_media
        variants = media.variants or {}
        variant_keys = (
            ('thumbnail',)
            if media.media_type == 'video'
            else ('large_1600', 'medium_800', 'thumbnail_200', 'thumbnail')
        )
        for key in variant_keys:
            if variants.get(key):
                return build_storage_url(request, variants[key])
        if media.media_type == 'image' and media.original_url:
            return build_storage_url(request, media.original_url)

    if post.cover_image:
        return build_storage_url(request, post.cover_image.url)

    if get_persisted_compose_mode(post.content) == 'text':
        return None

    return build_storage_url(request, get_first_content_image_url(post.content))
