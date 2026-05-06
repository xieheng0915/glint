from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('django_celery_beat', '0019_alter_periodictasks_options'),
        ('posts', '0003_bookmark'),
    ]

    operations = [
        migrations.CreateModel(
            name='AutoArchivePolicy',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=80, unique=True)),
                ('enabled', models.BooleanField(default=False)),
                ('older_than_days', models.PositiveIntegerField(default=30)),
                ('run_every', models.CharField(choices=[('daily', '每天'), ('weekly', '每周'), ('monthly', '每月')], default='weekly', max_length=12)),
                ('run_hour', models.PositiveSmallIntegerField(default=3)),
                ('run_minute', models.PositiveSmallIntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                (
                    'periodic_task',
                    models.OneToOneField(
                        blank=True,
                        editable=False,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name='auto_archive_policy',
                        to='django_celery_beat.periodictask',
                    ),
                ),
            ],
            options={
                'verbose_name_plural': 'auto archive policies',
                'ordering': ['name'],
            },
        ),
    ]
