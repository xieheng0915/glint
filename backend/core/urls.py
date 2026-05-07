"""Root URL configuration"""
from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import path, include
from django.views.generic import RedirectView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)
from apps.common import views as common_views
from apps.posts import views as post_views
from apps.users import views as user_views

urlpatterns = [
    path('', RedirectView.as_view(url='/admin/', permanent=False), name='root'),
    path('admin/', admin.site.urls),

    # API
    path('api/v1/', include([
        path('health/', common_views.health, name='health'),
        path('auth/', include('apps.users.auth_urls')),
        path('users/', include('apps.users.urls')),
        path('me/profile/', user_views.ProfileView.as_view(), name='me-profile'),
        path('me/templates/', user_views.MyTemplatesView.as_view(), name='me-templates'),
        path('templates/', user_views.GlobalTemplateListView.as_view(), name='template-list'),
        path('me/posts/', post_views.MyPostsView.as_view(), name='me-posts'),
        path('me/drafts/', post_views.MyDraftsView.as_view(), name='me-drafts'),
        path('posts/', include('apps.posts.urls')),
        path('categories/', post_views.CategoryListView.as_view(), name='category-list'),
        path(
            'categories/<slug:slug>/posts/',
            post_views.CategoryPostsView.as_view(),
            name='category-posts',
        ),
        path('tags/', post_views.TagListView.as_view(), name='tag-list'),
        path(
            'tags/<slug:slug>/posts/',
            post_views.TagPostsView.as_view(),
            name='tag-posts',
        ),
        path('media/', include('apps.media.urls')),
        path('ai/', include('apps.ai.urls')),
    ])),

    # OpenAPI documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # Prometheus metrics
    path('', include('django_prometheus.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

    import debug_toolbar
    urlpatterns += [path('__debug__/', include(debug_toolbar.urls))]
