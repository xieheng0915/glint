"""Generated writing support history."""
import uuid

from django.conf import settings
from django.db import models


class GeneratedContent(models.Model):
    MODE_OUTLINE = 'outline'
    MODE_DRAFT = 'draft'
    MODE_REWRITE = 'rewrite'
    MODE_SUMMARY = 'summary'
    MODE_TITLE = 'title'
    MODE_EXCERPT = 'excerpt'

    MODE_CHOICES = [
        (MODE_OUTLINE, 'Outline'),
        (MODE_DRAFT, 'Draft'),
        (MODE_REWRITE, 'Rewrite'),
        (MODE_SUMMARY, 'Summary'),
        (MODE_TITLE, 'Title'),
        (MODE_EXCERPT, 'Excerpt'),
    ]

    TONE_CHOICES = [
        ('neutral', 'Neutral'),
        ('professional', 'Professional'),
        ('casual', 'Casual'),
        ('playful', 'Playful'),
    ]

    LANGUAGE_CHOICES = [
        ('zh', 'Chinese'),
        ('en', 'English'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='generated_contents',
    )
    prompt = models.TextField(max_length=4000)
    mode = models.CharField(max_length=20, choices=MODE_CHOICES)
    source_content = models.TextField(blank=True, null=True)
    tone = models.CharField(max_length=20, choices=TONE_CHOICES, blank=True, null=True)
    language = models.CharField(max_length=2, choices=LANGUAGE_CHOICES, default='en')
    generated_text = models.TextField()
    suggestions = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['mode', '-created_at']),
        ]

    def __str__(self):
        return f'{self.mode}:{self.prompt[:40]}'
