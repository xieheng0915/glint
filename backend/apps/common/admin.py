"""Operational admin pages."""
from django.contrib import admin
from django.contrib.admin.models import LogEntry
from axes.models import AccessAttempt, AccessFailureLog
from unfold.admin import ModelAdmin
from unfold.contrib.filters.admin import RangeDateFilter


class ReadOnlyAdmin(ModelAdmin):
    """Read-only operational log admin."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


try:
    admin.site.unregister(AccessAttempt)
except admin.sites.NotRegistered:
    pass


@admin.register(AccessAttempt)
class AccessAttemptAdmin(ReadOnlyAdmin):
    list_display = [
        'username',
        'ip_address',
        'failures_since_start',
        'attempt_time',
        'path_info',
        'user_agent_preview',
    ]
    list_filter = [('attempt_time', RangeDateFilter)]
    search_fields = ['username', 'ip_address', 'path_info', 'user_agent']
    readonly_fields = [
        'username',
        'ip_address',
        'failures_since_start',
        'attempt_time',
        'path_info',
        'http_accept',
        'user_agent',
        'get_data',
        'post_data',
    ]
    date_hierarchy = 'attempt_time'
    ordering = ['-attempt_time']
    list_per_page = 50

    def user_agent_preview(self, obj):
        return obj.user_agent[:80]
    user_agent_preview.short_description = 'User agent'


try:
    admin.site.unregister(AccessFailureLog)
except admin.sites.NotRegistered:
    pass


@admin.register(AccessFailureLog)
class AccessFailureLogAdmin(ReadOnlyAdmin):
    list_display = [
        'username',
        'ip_address',
        'locked_out',
        'attempt_time',
        'path_info',
        'user_agent_preview',
    ]
    list_filter = ['locked_out', ('attempt_time', RangeDateFilter)]
    search_fields = ['username', 'ip_address', 'path_info', 'user_agent']
    readonly_fields = [
        'username',
        'ip_address',
        'locked_out',
        'attempt_time',
        'path_info',
        'http_accept',
        'user_agent',
    ]
    date_hierarchy = 'attempt_time'
    ordering = ['-attempt_time']
    list_per_page = 50

    def user_agent_preview(self, obj):
        return obj.user_agent[:80]
    user_agent_preview.short_description = 'User agent'


@admin.register(LogEntry)
class AdminActivityLogAdmin(ReadOnlyAdmin):
    list_display = ['action_time', 'user', 'content_type', 'object_repr', 'action_flag']
    list_filter = ['action_flag', 'content_type', ('action_time', RangeDateFilter)]
    search_fields = ['user__email', 'user__username', 'object_repr', 'change_message']
    readonly_fields = [
        'action_time',
        'user',
        'content_type',
        'object_id',
        'object_repr',
        'action_flag',
        'change_message',
    ]
    date_hierarchy = 'action_time'
    ordering = ['-action_time']
    list_per_page = 50
