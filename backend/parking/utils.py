from audit.models import AuditLog


def write_audit(user, action, entity_type, entity_id="", description=""):
    return AuditLog.objects.create(
        user=user if getattr(user, "is_authenticated", False) else None,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        description=description,
    )
