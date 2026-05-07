"""Project-level Prometheus metrics.

django-prometheus already exposes HTTP, database, and migration metrics. These
gauges add product/business counters that Grafana can display as live stats.
"""
import logging
from datetime import timedelta

from django.apps import apps
from django.db.models import Sum
from django.utils import timezone
from prometheus_client import Gauge

logger = logging.getLogger(__name__)

_REGISTERED = False
BUILT_IN_STANDARD_TEMPLATE_COUNT = 2


def _model(app_label, model_name):
    return apps.get_model(app_label, model_name)


def _count(app_label, model_name, **filters):
    try:
        return _model(app_label, model_name).objects.filter(**filters).count()
    except Exception:
        logger.debug(
            'Unable to collect metric count for %s.%s',
            app_label,
            model_name,
            exc_info=True,
        )
        return 0


def _sum(app_label, model_name, field, **filters):
    try:
        total = (
            _model(app_label, model_name)
            .objects.filter(**filters)
            .aggregate(total=Sum(field))
            .get('total')
        )
        return total or 0
    except Exception:
        logger.debug(
            'Unable to collect metric sum for %s.%s.%s',
            app_label,
            model_name,
            field,
            exc_info=True,
        )
        return 0


def _recent_count(app_label, model_name, date_field, **filters):
    since = timezone.now() - timedelta(hours=24)
    return _count(app_label, model_name, **{date_field + '__gte': since}, **filters)


def _set_count_function(gauge, label_values, app_label, model_name, **filters):
    gauge.labels(*label_values).set_function(
        lambda: _count(app_label, model_name, **filters),
    )


def _active_standard_template_count():
    return BUILT_IN_STANDARD_TEMPLATE_COUNT + _count(
        'users',
        'GlobalTemplate',
        is_active=True,
    )


def register_business_metrics():
    global _REGISTERED
    if _REGISTERED:
        return
    _REGISTERED = True

    posts_count = Gauge(
        'glint_posts_count',
        'Current number of posts by publication status.',
        ['status'],
    )
    post_views = Gauge(
        'glint_post_views_count',
        'Current sum of post view_count by publication status.',
        ['status'],
    )
    for status in ['draft', 'published', 'archived']:
        _set_count_function(posts_count, [status], 'posts', 'Post', status=status)
        post_views.labels(status).set_function(
            lambda status=status: _sum('posts', 'Post', 'view_count', status=status),
        )

    users_count = Gauge(
        'glint_users_count',
        'Current number of users by account state.',
        ['state'],
    )
    user_states = {
        'active': {'is_active': True},
        'inactive': {'is_active': False},
        'staff': {'is_staff': True},
        'verified': {'is_verified': True},
    }
    for state, filters in user_states.items():
        _set_count_function(users_count, [state], 'users', 'User', **filters)

    media_count = Gauge(
        'glint_media_assets_count',
        'Current number of uploaded media assets by type and processing status.',
        ['media_type', 'status'],
    )
    for media_type in ['image', 'video']:
        for status in ['uploading', 'processing', 'ready', 'failed']:
            _set_count_function(
                media_count,
                [media_type, status],
                'media_app',
                'Media',
                media_type=media_type,
                status=status,
            )

    comments_count = Gauge('glint_comments_count', 'Current number of comments.')
    comments_count.set_function(lambda: _count('posts', 'Comment'))

    likes_count = Gauge('glint_likes_count', 'Current number of likes.')
    likes_count.set_function(lambda: _count('posts', 'Like'))

    bookmarks_count = Gauge('glint_bookmarks_count', 'Current number of bookmarks.')
    bookmarks_count.set_function(lambda: _count('posts', 'Bookmark'))

    follows_count = Gauge('glint_follows_count', 'Current number of user follows.')
    follows_count.set_function(lambda: _count('users', 'Follow'))

    ai_generations_count = Gauge(
        'glint_ai_generations_count',
        'Current number of generated AI content records.',
    )
    ai_generations_count.set_function(lambda: _count('ai', 'GeneratedContent'))

    templates_count = Gauge(
        'glint_templates_count',
        'Current number of templates by scope and state.',
        ['scope', 'state'],
    )
    templates_count.labels('user', 'all').set_function(
        lambda: _count('users', 'UserTemplate'),
    )
    templates_count.labels('personal', 'all').set_function(
        lambda: _count('users', 'UserTemplate'),
    )
    templates_count.labels('built_in', 'active').set_function(
        lambda: BUILT_IN_STANDARD_TEMPLATE_COUNT,
    )
    templates_count.labels('standard', 'active').set_function(
        _active_standard_template_count,
    )
    templates_count.labels('all', 'active').set_function(
        lambda: _active_standard_template_count() + _count('users', 'UserTemplate'),
    )
    templates_count.labels('global', 'active').set_function(
        lambda: _count('users', 'GlobalTemplate', is_active=True),
    )
    templates_count.labels('global', 'inactive').set_function(
        lambda: _count('users', 'GlobalTemplate', is_active=False),
    )

    recent_count = Gauge(
        'glint_recent_24h_count',
        'Objects created during the last 24 hours by object type.',
        ['object_type'],
    )
    recent_count.labels('posts').set_function(
        lambda: _recent_count('posts', 'Post', 'created_at'),
    )
    recent_count.labels('users').set_function(
        lambda: _recent_count('users', 'User', 'date_joined'),
    )
    recent_count.labels('media').set_function(
        lambda: _recent_count('media_app', 'Media', 'created_at'),
    )
    recent_count.labels('comments').set_function(
        lambda: _recent_count('posts', 'Comment', 'created_at'),
    )

    archive_policies = Gauge(
        'glint_auto_archive_policies_count',
        'Current number of auto archive policies by enabled state.',
        ['enabled'],
    )
    archive_policies.labels('true').set_function(
        lambda: _count('posts', 'AutoArchivePolicy', enabled=True),
    )
    archive_policies.labels('false').set_function(
        lambda: _count('posts', 'AutoArchivePolicy', enabled=False),
    )
