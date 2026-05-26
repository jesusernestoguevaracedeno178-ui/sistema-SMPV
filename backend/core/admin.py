from django.contrib import admin
from core.models import UserPreference


@admin.register(UserPreference)
class UserPreferenceAdmin(admin.ModelAdmin):
    list_display = ('user', 'theme', 'font_size', 'created_at', 'updated_at')
    list_filter = ('theme', 'font_size')
    search_fields = ('user__username', 'user__email')
