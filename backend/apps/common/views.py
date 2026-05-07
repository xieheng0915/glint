"""Operational health endpoints."""
from django.core.cache import cache
from django.db import connections
from django.http import JsonResponse
from django.views.decorators.http import require_GET


def _check_database():
    with connections['default'].cursor() as cursor:
        cursor.execute('SELECT 1')
        cursor.fetchone()


def _check_cache():
    key = 'glint:healthcheck'
    cache.set(key, 'ok', timeout=10)
    if cache.get(key) != 'ok':
        raise RuntimeError('cache read/write check failed')
    cache.delete(key)


@require_GET
def health(request):
    checks = {}

    for name, check in {
        'database': _check_database,
        'cache': _check_cache,
    }.items():
        try:
            check()
        except Exception as exc:
            checks[name] = {'status': 'down', 'error': str(exc)}
        else:
            checks[name] = {'status': 'ok'}

    healthy = all(check['status'] == 'ok' for check in checks.values())
    return JsonResponse(
        {
            'status': 'ok' if healthy else 'degraded',
            'checks': checks,
        },
        status=200 if healthy else 503,
    )
