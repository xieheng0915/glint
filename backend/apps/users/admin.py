"""User admin - Unfold 主题样式"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from unfold.admin import ModelAdmin
from unfold.contrib.import_export.forms import ExportForm, ImportForm
from import_export.admin import ImportExportModelAdmin

from .models import User, Follow


@admin.register(User)
class UserAdmin(DjangoUserAdmin, ModelAdmin, ImportExportModelAdmin):
    """
    用户管理后台 - Django Admin 强大的核心展示.
    8 行配置就有完整的搜索/过滤/导出功能.
    """
    import_form_class = ImportForm
    export_form_class = ExportForm

    list_display = ['email', 'username', 'is_verified', 'is_staff', 'date_joined']
    list_filter = ['is_verified', 'is_staff', 'is_active', 'date_joined']
    search_fields = ['email', 'username', 'first_name', 'last_name']
    ordering = ['-date_joined']
    date_hierarchy = 'date_joined'

    fieldsets = (
        (None, {'fields': ('email', 'username', 'password')}),
        ('个人信息', {'fields': ('first_name', 'last_name', 'bio', 'avatar')}),
        ('状态', {'fields': ('is_verified', 'is_active', 'is_staff', 'is_superuser')}),
        ('权限', {'fields': ('groups', 'user_permissions')}),
        ('重要日期', {'fields': ('last_login', 'date_joined')}),
    )


@admin.register(Follow)
class FollowAdmin(ModelAdmin):
    list_display = ['follower', 'following', 'created_at']
    autocomplete_fields = ['follower', 'following']
    date_hierarchy = 'created_at'
