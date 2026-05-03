"""Media models - 媒体上传"""
import uuid
from django.db import models
from django.conf import settings


class Media(models.Model):
    """通用媒体资源(图片/视频)"""
    TYPE_CHOICES = [
        ('image', '图片'),
        ('video', '视频'),
    ]
    STATUS_CHOICES = [
        ('uploading', '上传中'),
        ('processing', '处理中'),
        ('ready', '可用'),
        ('failed', '失败'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='uploads'
    )
    media_type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='uploading')

    # 原始文件
    original_url = models.URLField(max_length=500)
    file_size = models.BigIntegerField(default=0)
    mime_type = models.CharField(max_length=100)

    # 图片元数据
    width = models.IntegerField(null=True, blank=True)
    height = models.IntegerField(null=True, blank=True)

    # 视频元数据
    duration = models.FloatField(null=True, blank=True)  # seconds

    # 处理产物 - 用 JSON 存多个变体的 URL
    variants = models.JSONField(default=dict, blank=True)
    # 例: {"thumbnail_200": "...", "medium_800": "...", "video_720p": "..."}

    error_message = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner', '-created_at']),
            models.Index(fields=['status', '-created_at']),
        ]

    def __str__(self):
        return f'{self.media_type}:{self.id}'
