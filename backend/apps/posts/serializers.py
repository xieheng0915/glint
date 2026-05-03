"""Post serializers"""
from rest_framework import serializers
from .models import Post, Category, Tag, Comment


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug']


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'slug']


class AuthorMiniSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    username = serializers.CharField(read_only=True)
    avatar = serializers.ImageField(read_only=True)


class PostListSerializer(serializers.ModelSerializer):
    """瀑布流列表用的精简版"""
    author = AuthorMiniSerializer(read_only=True)
    category = CategorySerializer(read_only=True)

    class Meta:
        model = Post
        fields = [
            'id', 'title', 'slug', 'excerpt',
            'cover_image', 'cover_aspect_ratio',
            'author', 'category',
            'view_count', 'like_count',
            'published_at',
        ]


class PostDetailSerializer(serializers.ModelSerializer):
    """详情页用的完整版"""
    author = AuthorMiniSerializer(read_only=True)
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)

    class Meta:
        model = Post
        fields = [
            'id', 'title', 'slug', 'content', 'excerpt',
            'cover_image', 'cover_aspect_ratio',
            'author', 'category', 'tags',
            'status', 'view_count', 'like_count',
            'created_at', 'updated_at', 'published_at',
        ]
        read_only_fields = ['view_count', 'like_count', 'slug']


class CommentSerializer(serializers.ModelSerializer):
    author = AuthorMiniSerializer(read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ['id', 'content', 'author', 'parent', 'replies', 'created_at']

    def get_replies(self, obj):
        if obj.parent is None:
            return CommentSerializer(obj.replies.all()[:5], many=True).data
        return []
