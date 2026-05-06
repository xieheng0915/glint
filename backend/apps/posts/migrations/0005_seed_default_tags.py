from django.db import migrations


DEFAULT_TAGS = [
    ('旅行', 'travel'),
    ('摄影', 'photography'),
    ('生活', 'lifestyle'),
    ('手帐', 'journal'),
    ('插画', 'illustration'),
    ('灵感', 'inspiration'),
    ('咖啡', 'coffee'),
    ('花园', 'garden'),
    ('美食', 'food'),
    ('建筑', 'architecture'),
    ('自然', 'nature'),
]


def seed_default_tags(apps, schema_editor):
    Tag = apps.get_model('posts', 'Tag')
    for name, slug in DEFAULT_TAGS:
        Tag.objects.get_or_create(slug=slug, defaults={'name': name})


class Migration(migrations.Migration):
    dependencies = [
        ('posts', '0004_autoarchivepolicy'),
    ]

    operations = [
        migrations.RunPython(seed_default_tags, migrations.RunPython.noop),
    ]
