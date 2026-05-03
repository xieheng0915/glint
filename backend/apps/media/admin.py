"""Media admin"""
from django.contrib import admin
from unfold.admin import ModelAdmin
from .models import Media


@admin.register(Media)
class MediaAdmin(ModelAdmin):
    list_display = ['id', 'owner', 'media_type', 'status', 'file_size', 'created_at']
    list_filter = ['media_type', 'status', 'created_at']
    search_fields = ['owner__email', 'id']
    autocomplete_fields = ['owner']
    readonly_fields = ['id', 'created_at', 'updated_at', 'variants', 'width', 'height', 'duration']
    date_hierarchy = 'created_at'
