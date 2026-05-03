"""Post admin - 展示 Django Admin 的强大"""
from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline
from unfold.contrib.filters.admin import RangeDateFilter

from .models import Post, Category, Tag, Comment, Like


class CommentInline(TabularInline):
    model = Comment
    extra = 0
    fields = ['author', 'content', 'created_at']
    readonly_fields = ['created_at']
    fk_name = 'post'


@admin.register(Post)
class PostAdmin(ModelAdmin):
    """文章管理 - 几乎不写代码就有完整的后台"""
    list_display = [
        'title',
        'author',
        'category',
        'status',
        'view_count',
        'like_count',
        'published_at',
        'updated_at',
    ]
    list_filter = ['status', 'category', 'tags', ('published_at', RangeDateFilter)]
    search_fields = ['title', 'content', 'author__email', 'author__username']
    autocomplete_fields = ['author', 'category', 'tags', 'cover_media']
    prepopulated_fields = {'slug': ('title',)}
    date_hierarchy = 'created_at'
    list_per_page = 30

    fieldsets = (
        ('基本', {'fields': ('title', 'slug', 'author', 'status')}),
        (
            '内容',
            {'fields': ('excerpt', 'content', 'cover_image', 'cover_media', 'cover_aspect_ratio')},
        ),
        ('分类', {'fields': ('category', 'tags')}),
        ('统计', {
            'fields': ('view_count', 'like_count'),
            'classes': ('collapse',),
        }),
        ('时间', {
            'fields': ('published_at', 'autosaved_at', 'created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )
    readonly_fields = ['created_at', 'updated_at', 'autosaved_at', 'view_count', 'like_count']
    inlines = [CommentInline]

    actions = ['publish_posts', 'archive_posts']

    @admin.action(description='发布选中的文章')
    def publish_posts(self, request, queryset):
        from django.utils import timezone
        queryset.update(status='published', published_at=timezone.now())

    @admin.action(description='归档选中的文章')
    def archive_posts(self, request, queryset):
        queryset.update(status='archived')


@admin.register(Category)
class CategoryAdmin(ModelAdmin):
    list_display = ['name', 'slug']
    search_fields = ['name']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Tag)
class TagAdmin(ModelAdmin):
    list_display = ['name', 'slug']
    search_fields = ['name']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Comment)
class CommentAdmin(ModelAdmin):
    list_display = ['author', 'post', 'content_preview', 'created_at']
    list_filter = ['created_at']
    search_fields = ['content', 'author__email', 'post__title']
    autocomplete_fields = ['author', 'post', 'parent']

    def content_preview(self, obj):
        return obj.content[:80]
    content_preview.short_description = '内容预览'


@admin.register(Like)
class LikeAdmin(ModelAdmin):
    list_display = ['user', 'post', 'created_at']
    autocomplete_fields = ['user', 'post']
