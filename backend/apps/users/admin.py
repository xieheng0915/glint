"""User admin - Unfold 主题样式"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.db.models import Count, Sum
from django.db.models.functions import Coalesce
from django.urls import reverse
from django.utils.html import format_html
from unfold.admin import ModelAdmin
from unfold.contrib.import_export.forms import ExportForm, ImportForm
from import_export.admin import ImportExportModelAdmin
from urllib.parse import urlencode

from .models import Follow, GlobalTemplate, User, UserTemplate


@admin.register(User)
class UserAdmin(DjangoUserAdmin, ModelAdmin, ImportExportModelAdmin):
    """
    用户管理后台 - Django Admin 强大的核心展示.
    8 行配置就有完整的搜索/过滤/导出功能.
    """
    import_form_class = ImportForm
    export_form_class = ExportForm

    list_display = [
        'email',
        'username',
        'is_active',
        'is_verified',
        'is_staff',
        'post_count_link',
        'received_like_count',
        'received_view_count',
        'follower_count_link',
        'date_joined',
    ]
    list_editable = ['is_active', 'is_verified', 'is_staff']
    list_filter = ['is_verified', 'is_staff', 'is_active', 'date_joined']
    search_fields = ['email', 'username', 'first_name', 'last_name']
    ordering = ['-date_joined']
    date_hierarchy = 'date_joined'
    list_per_page = 30

    fieldsets = (
        (None, {'fields': ('email', 'username', 'password')}),
        ('个人信息', {'fields': ('first_name', 'last_name', 'bio', 'avatar')}),
        ('状态', {'fields': ('is_verified', 'is_active', 'is_staff', 'is_superuser')}),
        ('权限', {'fields': ('groups', 'user_permissions')}),
        ('重要日期', {'fields': ('last_login', 'date_joined')}),
    )
    actions = [
        'enable_users',
        'disable_users',
        'mark_verified',
        'mark_unverified',
    ]

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .annotate(
                admin_post_count=Count('posts', distinct=True),
                admin_received_like_count=Coalesce(Sum('posts__like_count'), 0),
                admin_received_view_count=Coalesce(Sum('posts__view_count'), 0),
                admin_follower_count=Count('followers', distinct=True),
            )
        )

    def post_count_link(self, obj):
        url = reverse('admin:posts_post_changelist')
        query = urlencode({'author__id__exact': obj.pk})
        return format_html('<a href="{}?{}">{}</a>', url, query, obj.admin_post_count)
    post_count_link.short_description = '发帖数'
    post_count_link.admin_order_field = 'admin_post_count'

    def received_like_count(self, obj):
        return obj.admin_received_like_count
    received_like_count.short_description = '获赞数'
    received_like_count.admin_order_field = 'admin_received_like_count'

    def received_view_count(self, obj):
        return obj.admin_received_view_count
    received_view_count.short_description = '浏览数'
    received_view_count.admin_order_field = 'admin_received_view_count'

    def follower_count_link(self, obj):
        url = reverse('admin:users_follow_changelist')
        query = urlencode({'following__id__exact': obj.pk})
        return format_html('<a href="{}?{}">{}</a>', url, query, obj.admin_follower_count)
    follower_count_link.short_description = '被关注数'
    follower_count_link.admin_order_field = 'admin_follower_count'

    @admin.action(description='启用选中的用户')
    def enable_users(self, request, queryset):
        queryset.update(is_active=True)

    @admin.action(description='禁用选中的用户')
    def disable_users(self, request, queryset):
        queryset.update(is_active=False)

    @admin.action(description='标记为已验证')
    def mark_verified(self, request, queryset):
        queryset.update(is_verified=True)

    @admin.action(description='标记为未验证')
    def mark_unverified(self, request, queryset):
        queryset.update(is_verified=False)


@admin.register(Follow)
class FollowAdmin(ModelAdmin):
    list_display = ['follower', 'following', 'created_at']
    list_filter = ['created_at']
    autocomplete_fields = ['follower', 'following']
    search_fields = ['follower__email', 'follower__username', 'following__email', 'following__username']
    date_hierarchy = 'created_at'


@admin.register(UserTemplate)
class UserTemplateAdmin(ModelAdmin):
    list_display = ['name', 'owner', 'created_at']
    autocomplete_fields = ['owner']
    search_fields = ['name', 'owner__email', 'owner__username']
    date_hierarchy = 'created_at'


@admin.register(GlobalTemplate)
class GlobalTemplateAdmin(ModelAdmin):
    list_display = ['name', 'slug', 'is_active', 'sort_order', 'created_at', 'updated_at']
    list_editable = ['is_active', 'sort_order']
    list_filter = ['is_active', 'created_at']
    search_fields = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ['id', 'created_at', 'updated_at']
    date_hierarchy = 'created_at'
