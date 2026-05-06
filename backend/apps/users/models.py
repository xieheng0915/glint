"""User models"""
import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models


def user_template_upload_to(instance, filename):
    extension = filename.rsplit('.', 1)[-1].lower() if '.' in filename else 'image'
    return f'templates/{instance.owner_id}/{uuid.uuid4()}.{extension}'


def global_template_upload_to(instance, filename):
    extension = filename.rsplit('.', 1)[-1].lower() if '.' in filename else 'image'
    return f'templates/global/{uuid.uuid4()}.{extension}'


class User(AbstractUser):
    """
    自定义 User 模型 - 即使初期不需要,加自定义字段时不用迁移整个数据库.
    Django 强烈建议每个项目都从一开始就用自定义 User.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    bio = models.TextField(blank=True, max_length=500)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    is_verified = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        ordering = ['-date_joined']

    def __str__(self):
        return self.email


class Follow(models.Model):
    """用户关注关系"""
    follower = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='following'
    )
    following = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='followers'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['follower', 'following']]
        indexes = [
            models.Index(fields=['follower', '-created_at']),
            models.Index(fields=['following', '-created_at']),
        ]


class UserTemplate(models.Model):
    """用户私有背景模板"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='templates',
    )
    name = models.CharField(max_length=80)
    image = models.ImageField(upload_to=user_template_upload_to)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner', '-created_at'], name='users_usert_owner_i_c5a07d_idx'),
        ]

    def __str__(self):
        return self.name


class GlobalTemplate(models.Model):
    """所有用户共用的背景模板"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=90, unique=True)
    image = models.ImageField(upload_to=global_template_upload_to)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'name']
        indexes = [
            models.Index(fields=['is_active', 'sort_order'], name='users_globa_is_acti_964177_idx'),
        ]

    def __str__(self):
        return self.name
