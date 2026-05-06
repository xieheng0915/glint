"""Post models - 文章/内容核心"""
import uuid
from django.db import models
from django.conf import settings
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(max_length=50, unique=True)

    class Meta:
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name


class Tag(models.Model):
    name = models.CharField(max_length=30, unique=True)
    slug = models.SlugField(max_length=30, unique=True)

    def __str__(self):
        return self.name


class Post(models.Model):
    """博客文章"""
    STATUS_CHOICES = [
        ('draft', '草稿'),
        ('published', '已发布'),
        ('archived', '已归档'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posts'
    )
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    content = models.TextField()
    excerpt = models.CharField(max_length=300, blank=True)

    # 封面图 - 瀑布流卡片用
    cover_image = models.ImageField(upload_to='covers/', blank=True, null=True)
    cover_media = models.ForeignKey(
        'media_app.Media',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='cover_posts',
    )
    cover_aspect_ratio = models.FloatField(default=1.0)  # 瀑布流必需

    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='posts'
    )
    tags = models.ManyToManyField(Tag, blank=True, related_name='posts')

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    view_count = models.PositiveIntegerField(default=0)
    like_count = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    autosaved_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-published_at', '-created_at']
        indexes = [
            models.Index(fields=['-published_at']),
            models.Index(fields=['author', '-created_at']),
            models.Index(fields=['status', '-published_at']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._build_unique_slug()
        super().save(*args, **kwargs)

    def _build_unique_slug(self):
        base_slug = slugify(self.title)[:180] or str(self.id)[:8]
        slug = base_slug
        suffix = 2

        while Post.objects.exclude(pk=self.pk).filter(slug=slug).exists():
            slug = f'{base_slug}-{suffix}'
            suffix += 1

        return slug

    def __str__(self):
        return self.title


class AutoArchivePolicy(models.Model):
    """定期归档已发布帖子的策略"""

    RUN_DAILY = 'daily'
    RUN_WEEKLY = 'weekly'
    RUN_MONTHLY = 'monthly'
    RUN_EVERY_CHOICES = [
        (RUN_DAILY, '每天'),
        (RUN_WEEKLY, '每周'),
        (RUN_MONTHLY, '每月'),
    ]

    name = models.CharField(max_length=80, unique=True)
    enabled = models.BooleanField(default=False)
    older_than_days = models.PositiveIntegerField(default=30)
    run_every = models.CharField(
        max_length=12,
        choices=RUN_EVERY_CHOICES,
        default=RUN_WEEKLY,
    )
    run_hour = models.PositiveSmallIntegerField(default=3)
    run_minute = models.PositiveSmallIntegerField(default=0)
    periodic_task = models.OneToOneField(
        'django_celery_beat.PeriodicTask',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        editable=False,
        related_name='auto_archive_policy',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'auto archive policies'

    def __str__(self):
        return self.name


class Like(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='likes'
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['user', 'post']]
        indexes = [models.Index(fields=['post', '-created_at'])]


class Bookmark(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='bookmarks'
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='bookmarks')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['user', 'post']]
        indexes = [
            models.Index(fields=['post', '-created_at'], name='posts_bookm_post_id_f4a9d2_idx'),
            models.Index(fields=['user', '-created_at'], name='posts_bookm_user_id_2c9b60_idx'),
        ]


class Comment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='comments'
    )
    parent = models.ForeignKey(
        'self', on_delete=models.CASCADE, null=True, blank=True,
        related_name='replies'
    )
    content = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['post', '-created_at'])]
