"""Post admin - 展示 Django Admin 的强大"""
import json

from django.contrib import admin
from django.conf import settings
from django.db.models import Count
from django.urls import reverse
from django.utils.html import format_html
from django_celery_beat.models import CrontabSchedule, PeriodicTask
from unfold.admin import ModelAdmin, TabularInline
from unfold.contrib.filters.admin import RangeDateFilter
from urllib.parse import urlencode

from .models import AutoArchivePolicy, Bookmark, Post, Category, Tag, Comment, Like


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
        'author_link',
        'category',
        'status',
        'view_count',
        'like_count_link',
        'bookmark_count_link',
        'comment_count_link',
        'published_at',
        'updated_at',
    ]
    list_filter = ['status', 'author', 'category', 'tags', ('published_at', RangeDateFilter)]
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
    readonly_fields = [
        'created_at',
        'updated_at',
        'autosaved_at',
        'view_count',
        'like_count',
        'bookmark_count_link',
        'comment_count_link',
    ]
    inlines = [CommentInline]

    actions = ['publish_posts', 'archive_posts']

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related('author', 'category')
            .annotate(
                admin_bookmark_count=Count('bookmarks', distinct=True),
                admin_comment_count=Count('comments', distinct=True),
            )
        )

    def author_link(self, obj):
        url = reverse('admin:users_user_change', args=[obj.author_id])
        return format_html('<a href="{}">{}</a>', url, obj.author)
    author_link.short_description = '作者'
    author_link.admin_order_field = 'author__email'

    def like_count_link(self, obj):
        url = reverse('admin:posts_like_changelist')
        query = urlencode({'post__id__exact': obj.pk})
        return format_html('<a href="{}?{}">{}</a>', url, query, obj.like_count)
    like_count_link.short_description = '点赞'
    like_count_link.admin_order_field = 'like_count'

    def bookmark_count_link(self, obj):
        url = reverse('admin:posts_bookmark_changelist')
        query = urlencode({'post__id__exact': obj.pk})
        return format_html('<a href="{}?{}">{}</a>', url, query, obj.admin_bookmark_count)
    bookmark_count_link.short_description = '收藏'
    bookmark_count_link.admin_order_field = 'admin_bookmark_count'

    def comment_count_link(self, obj):
        url = reverse('admin:posts_comment_changelist')
        query = urlencode({'post__id__exact': obj.pk})
        return format_html('<a href="{}?{}">{}</a>', url, query, obj.admin_comment_count)
    comment_count_link.short_description = '评论'
    comment_count_link.admin_order_field = 'admin_comment_count'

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
    list_display = ['name', 'slug', 'post_count_link']
    search_fields = ['name']
    prepopulated_fields = {'slug': ('name',)}

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(admin_post_count=Count('posts', distinct=True))

    def post_count_link(self, obj):
        url = reverse('admin:posts_post_changelist')
        query = urlencode({'tags__id__exact': obj.pk})
        return format_html('<a href="{}?{}">{}</a>', url, query, obj.admin_post_count)
    post_count_link.short_description = '帖子数'
    post_count_link.admin_order_field = 'admin_post_count'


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
    list_filter = ['created_at']
    search_fields = ['user__email', 'user__username', 'post__title']
    autocomplete_fields = ['user', 'post']
    date_hierarchy = 'created_at'


@admin.register(Bookmark)
class BookmarkAdmin(ModelAdmin):
    list_display = ['user', 'post', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__email', 'user__username', 'post__title']
    autocomplete_fields = ['user', 'post']
    date_hierarchy = 'created_at'


@admin.register(AutoArchivePolicy)
class AutoArchivePolicyAdmin(ModelAdmin):
    list_display = [
        'name',
        'enabled',
        'older_than_days',
        'run_every',
        'schedule_display',
        'periodic_task_link',
        'updated_at',
    ]
    list_editable = ['enabled']
    list_filter = ['enabled', 'run_every', 'created_at']
    readonly_fields = ['periodic_task_link', 'created_at', 'updated_at']
    search_fields = ['name']
    fieldsets = (
        ('策略', {'fields': ('name', 'enabled', 'older_than_days')}),
        ('运行时间', {'fields': ('run_every', 'run_hour', 'run_minute')}),
        ('Celery Beat', {'fields': ('periodic_task_link',)}),
        ('时间', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
    )

    def schedule_display(self, obj):
        return f'{obj.get_run_every_display()} {obj.run_hour:02d}:{obj.run_minute:02d}'
    schedule_display.short_description = '运行计划'

    def periodic_task_link(self, obj):
        if not obj.periodic_task_id:
            return '-'
        url = reverse('admin:django_celery_beat_periodictask_change', args=[obj.periodic_task_id])
        return format_html('<a href="{}">{}</a>', url, obj.periodic_task.name)
    periodic_task_link.short_description = '定时任务'

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        task = self._sync_periodic_task(obj)
        if obj.periodic_task_id != task.pk:
            AutoArchivePolicy.objects.filter(pk=obj.pk).update(periodic_task=task)
            obj.periodic_task = task

    def delete_model(self, request, obj):
        task = obj.periodic_task
        super().delete_model(request, obj)
        if task:
            task.delete()

    def delete_queryset(self, request, queryset):
        task_ids = list(queryset.exclude(periodic_task__isnull=True).values_list('periodic_task_id', flat=True))
        super().delete_queryset(request, queryset)
        PeriodicTask.objects.filter(pk__in=task_ids).delete()

    def _sync_periodic_task(self, policy):
        day_of_week = '*'
        day_of_month = '*'
        if policy.run_every == AutoArchivePolicy.RUN_WEEKLY:
            day_of_week = '1'
        elif policy.run_every == AutoArchivePolicy.RUN_MONTHLY:
            day_of_month = '1'

        schedule, _ = CrontabSchedule.objects.get_or_create(
            minute=str(policy.run_minute),
            hour=str(policy.run_hour),
            day_of_week=day_of_week,
            day_of_month=day_of_month,
            month_of_year='*',
            timezone=settings.TIME_ZONE,
        )
        task_name = f'glint-auto-archive-policy-{policy.pk}'
        task, _ = PeriodicTask.objects.update_or_create(
            name=task_name,
            defaults={
                'task': 'apps.posts.tasks.archive_posts_by_policy',
                'args': json.dumps([policy.pk]),
                'crontab': schedule,
                'interval': None,
                'solar': None,
                'clocked': None,
                'enabled': policy.enabled,
                'description': (
                    f'Archive published posts older than {policy.older_than_days} days '
                    f'for policy "{policy.name}".'
                ),
            },
        )
        return task
