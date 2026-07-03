from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from deps import CurrentUser, get_current_user, get_supabase
from models import TaskCreate, TaskLogUpsert, TaskUpdate

router = APIRouter(tags=["tasks"])


@router.post("/tracks/{track_id}/tasks")
def create_task(
    track_id: str,
    payload: TaskCreate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    result = supabase.table("tasks").insert({**payload.model_dump(), "track_id": track_id}).execute()
    return result.data[0]


@router.patch("/tasks/{task_id}")
def update_task(
    task_id: str,
    payload: TaskUpdate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    fields = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = supabase.table("tasks").update(fields).eq("id", task_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Task not found")
    return result.data[0]


@router.delete("/tasks/{task_id}")
def delete_task(
    task_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    supabase.table("tasks").delete().eq("id", task_id).execute()
    return {"ok": True}


@router.get("/task_logs")
def get_task_logs(
    log_date: date,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    result = (
        supabase.table("task_logs")
        .select("*")
        .eq("user_id", user.id)
        .eq("log_date", log_date.isoformat())
        .execute()
    )
    return result.data


@router.put("/task_logs")
def upsert_task_log(
    payload: TaskLogUpsert,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    result = (
        supabase.table("task_logs")
        .upsert(
            {
                "task_id": payload.task_id,
                "user_id": user.id,
                "log_date": payload.log_date.isoformat(),
                "done": payload.done,
            },
            on_conflict="task_id,log_date",
        )
        .execute()
    )
    return result.data[0]


@router.get("/tasks/completion")
def completion_report(
    range: str = "30d",
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Server-side aggregation so the frontend never has to reduce raw
    per-task rows itself — keeps the payload small as task count grows."""
    days = int(range.rstrip("d")) if range.endswith("d") else 30
    since = (date.today() - timedelta(days=days - 1)).isoformat()

    tracks = supabase.table("tracks").select("id, label, emoji").eq("user_id", user.id).execute().data
    track_ids = [t["id"] for t in tracks]
    tasks = (
        supabase.table("tasks").select("id, track_id").in_("track_id", track_ids).execute().data
        if track_ids
        else []
    )
    task_to_track = {t["id"]: t["track_id"] for t in tasks}
    total_tasks_per_track = {}
    for t in tasks:
        total_tasks_per_track[t["track_id"]] = total_tasks_per_track.get(t["track_id"], 0) + 1

    logs = (
        supabase.table("task_logs")
        .select("task_id, log_date, done")
        .eq("user_id", user.id)
        .gte("log_date", since)
        .execute()
        .data
    )

    # Daily completion %, across all tracks
    by_day: dict[str, list[bool]] = {}
    for log in logs:
        by_day.setdefault(log["log_date"], []).append(log["done"])
    daily = [
        {
            "date": d,
            "pct": round(100 * sum(v) / len(v)) if v else 0,
        }
        for d, v in sorted(by_day.items())
    ]
    rolling_7day = round(sum(d["pct"] for d in daily[-7:]) / len(daily[-7:])) if daily else 0

    # Per-track weekly completion for the last 4 weeks
    by_track_week: dict[tuple[str, int], list[bool]] = {}
    today = date.today()
    for log in logs:
        track_id = task_to_track.get(log["task_id"])
        if not track_id:
            continue
        log_d = date.fromisoformat(log["log_date"])
        week_idx = (today - log_d).days // 7
        if week_idx > 3:
            continue
        by_track_week.setdefault((track_id, week_idx), []).append(log["done"])

    per_track_weekly = []
    for t in tracks:
        weeks = []
        for w in range(3, -1, -1):
            v = by_track_week.get((t["id"], w), [])
            weeks.append({"week": f"W-{w}", "pct": round(100 * sum(v) / len(v)) if v else 0})
        per_track_weekly.append({"track_id": t["id"], "label": t["label"], "emoji": t["emoji"], "weeks": weeks})

    return {"daily": daily, "rolling_7day": rolling_7day, "per_track_weekly": per_track_weekly}
