import apps.users.models
from django.db import migrations, models
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0003_usertemplate'),
    ]

    operations = [
        migrations.CreateModel(
            name='GlobalTemplate',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=80, unique=True)),
                ('slug', models.SlugField(max_length=90, unique=True)),
                ('image', models.ImageField(upload_to=apps.users.models.global_template_upload_to)),
                ('is_active', models.BooleanField(default=True)),
                ('sort_order', models.PositiveIntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'ordering': ['sort_order', 'name'],
                'indexes': [
                    models.Index(fields=['is_active', 'sort_order'], name='users_globa_is_acti_964177_idx'),
                ],
            },
        ),
    ]
