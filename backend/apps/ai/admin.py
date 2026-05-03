"""Admin configuration for generated content."""
from django.contrib import admin
from unfold.admin import ModelAdmin
from unfold.contrib.filters.admin import RangeDateFilter

from .models import GeneratedContent


@admin.register(GeneratedContent)
class GeneratedContentAdmin(ModelAdmin):
    list_display = ['id', 'user', 'mode', 'tone', 'language', 'created_at']
    list_filter = ['mode', 'tone', 'language', ('created_at', RangeDateFilter)]
    search_fields = ['prompt', 'generated_text', 'user__email', 'user__username']
    autocomplete_fields = ['user']
    readonly_fields = ['id', 'created_at']
    date_hierarchy = 'created_at'
    list_per_page = 30

    fieldsets = (
        ('Owner', {'fields': ('id', 'user', 'created_at')}),
        ('Request', {'fields': ('mode', 'tone', 'language', 'prompt', 'source_content')}),
        ('Response', {'fields': ('generated_text', 'suggestions')}),
    )
