"""Scheduled post maintenance tasks."""
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from .models import AutoArchivePolicy, Post


@shared_task
def archive_posts_by_policy(policy_id):
    """Archive published posts older than the configured policy window."""
    policy = AutoArchivePolicy.objects.filter(pk=policy_id, enabled=True).first()
    if not policy:
        return {'archived': 0, 'reason': 'policy disabled or missing'}

    cutoff = timezone.now() - timedelta(days=policy.older_than_days)
    archived = (
        Post.objects.filter(
            status='published',
            published_at__isnull=False,
            published_at__lt=cutoff,
        )
        .update(status='archived')
    )
    return {'archived': archived, 'cutoff': cutoff.isoformat()}
