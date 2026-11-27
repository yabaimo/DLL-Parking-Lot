from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.models import User

from .models import UserProfile
from parking.utils import write_audit


class ProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    extra = 0


class UserAdmin(DjangoUserAdmin):
    inlines = [ProfileInline]

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        write_audit(request.user, "personnel_account_updated" if change else "personnel_account_created", "user", obj.pk, f"Personnel account {obj.get_username()} saved in Django Admin")

    def save_formset(self, request, form, formset, change):
        profile_formset = formset.model is UserProfile
        super().save_formset(request, form, formset, change)
        if profile_formset and (formset.changed_objects or formset.new_objects):
            write_audit(request.user, "personnel_role_updated", "user_profile", form.instance.pk, f"Role profile updated for {form.instance.get_username()}")


admin.site.unregister(User)
admin.site.register(User, UserAdmin)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role")
    list_filter = ("role",)

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        write_audit(request.user, "personnel_role_updated", "user_profile", obj.pk, f"Role profile updated for {obj.user.get_username()}")
