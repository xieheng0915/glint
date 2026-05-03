# Generated manually because Django is not installed in this environment.
import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='GeneratedContent',
            fields=[
                (
                    'id',
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ('prompt', models.TextField(max_length=4000)),
                (
                    'mode',
                    models.CharField(
                        choices=[
                            ('outline', 'Outline'),
                            ('draft', 'Draft'),
                            ('rewrite', 'Rewrite'),
                            ('summary', 'Summary'),
                            ('title', 'Title'),
                            ('excerpt', 'Excerpt'),
                        ],
                        max_length=20,
                    ),
                ),
                ('source_content', models.TextField(blank=True, null=True)),
                (
                    'tone',
                    models.CharField(
                        blank=True,
                        choices=[
                            ('neutral', 'Neutral'),
                            ('professional', 'Professional'),
                            ('casual', 'Casual'),
                            ('playful', 'Playful'),
                        ],
                        max_length=20,
                        null=True,
                    ),
                ),
                (
                    'language',
                    models.CharField(
                        choices=[('zh', 'Chinese'), ('en', 'English')],
                        default='en',
                        max_length=2,
                    ),
                ),
                ('generated_text', models.TextField()),
                ('suggestions', models.JSONField(blank=True, default=list)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                (
                    'user',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='generated_contents',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                'ordering': ['-created_at'],
                'indexes': [
                    models.Index(fields=['user', '-created_at'], name='ai_generated_user_idx'),
                    models.Index(fields=['mode', '-created_at'], name='ai_generated_mode_idx'),
                ],
            },
        ),
    ]
