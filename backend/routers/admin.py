from datetime import date, timedelta

from fastapi import APIRouter, Depends

from deps import CurrentUser, get_admin_user, service_client

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users")
def list_users(_: CurrentUser = Depends(get_admin_user)):
    profiles = service_client.table("profiles").select("*").execute().data
    since = (date.today() - timedelta(days=6)).isoformat()

    users = []
    for p in profiles:
        logs = (
            service_client.table("task_logs")
            .select("done, log_date")
            .eq("user_id", p["id"])
            .gte("log_date", since)
            .execute()
            .data
        )
        pct_7day = round(100 * sum(l["done"] for l in logs) / len(logs)) if logs else 0
        last_active = max((l["log_date"] for l in logs), default=None)
        users.append({
            "id": p["id"],
            "username": p.get("username"),
            "display_name": p["display_name"],
            "onboarded": p["onboarded"],
            "role": p["role"],
            "last_active": last_active,
            "completion_7day": pct_7day,
        })
    return users


@router.get("/users/{user_id}")
def get_user_detail(user_id: str, _: CurrentUser = Depends(get_admin_user)):
    profile = service_client.table("profiles").select("*").eq("id", user_id).single().execute().data
    tracks = (
        service_client.table("tracks")
        .select("*, tasks(*)")
        .eq("user_id", user_id)
        .order("sort_order")
        .execute()
        .data
    )
    journal = (
        service_client.table("journal_entries")
        .select("*")
        .eq("user_id", user_id)
        .order("entry_date", desc=True)
        .limit(5)
        .execute()
        .data
    )
    since = (date.today() - timedelta(days=29)).isoformat()
    logs = (
        service_client.table("task_logs")
        .select("task_id, log_date, done")
        .eq("user_id", user_id)
        .gte("log_date", since)
        .execute()
        .data
    )
    return {"profile": profile, "tracks": tracks, "journal": journal, "task_logs": logs}
