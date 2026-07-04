import json
import os
from datetime import date, timedelta

import anthropic
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from deps import CurrentUser, get_current_user, get_supabase

router = APIRouter(prefix="/intel", tags=["intel"])

_client_cache = {}


def _get_client():
    if "c" not in _client_cache:
        api_key = os.environ.get("ANTHROPIC_API_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="Intel not configured (missing ANTHROPIC_API_KEY)")
        _client_cache["c"] = anthropic.Anthropic(api_key=api_key)
    return _client_cache["c"]

INTEL_SYSTEM_PROMPT = """You are the user's personal performance coach embedded in their 90-day Life OS dashboard.
You have deep context on their situation from the profile and track data provided.

Your job: Analyze the data provided and give a sharp, specific daily intel report.

Rules:
- Be direct. No filler. No "Great work!" No generic advice.
- Every piece of advice must be specific to the data, not generic coaching.
- If a track is slipping, say what specifically to do TODAY — not "try harder."
- If Whoop recovery is low, connect it to reactivity/risk if relevant.
- Flag self-sabotage early warning signs if the pattern in the data matches their stated pattern.
- Max 400 words total. Structured by track. Scannable.

Output format (JSON only, no markdown, no preamble):
{
  "headline": "one sentence summary of today's state",
  "whoopIntel": "1-2 sentences connecting recovery score to today's recommended approach (null if no whoop data)",
  "alerts": ["array of 0-3 critical flags — only things that need attention TODAY"],
  "tracks": [
    {
      "id": "track_id",
      "emoji": "emoji",
      "label": "track name",
      "status": "green|amber|red",
      "insight": "1-2 sentences specific to their data",
      "action": "1 specific thing to do TODAY"
    }
  ],
  "northStar": "1 sentence reminder of the objective that matters most right now"
}"""


def _build_context(supabase: Client, user_id: str) -> dict:
    profile = supabase.table("profiles").select("*").eq("id", user_id).single().execute().data
    tracks = (
        supabase.table("tracks")
        .select("*, tasks(*)")
        .eq("user_id", user_id)
        .eq("active", True)
        .execute()
        .data
    )

    since = (date.today() - timedelta(days=6)).isoformat()
    logs = (
        supabase.table("task_logs")
        .select("task_id, log_date, done")
        .eq("user_id", user_id)
        .gte("log_date", since)
        .execute()
        .data
    )
    logs_by_task: dict[str, dict[str, bool]] = {}
    for log in logs:
        logs_by_task.setdefault(log["task_id"], {})[log["log_date"]] = log["done"]

    track_stats = []
    for t in tracks:
        task_ids = [tk["id"] for tk in t["tasks"]]
        total = len(task_ids)
        pct_by_day = []
        for i in range(6, -1, -1):
            d = (date.today() - timedelta(days=i)).isoformat()
            done_count = sum(1 for tid in task_ids if logs_by_task.get(tid, {}).get(d))
            pct_by_day.append(round(100 * done_count / total) if total else 0)
        avg7 = round(sum(pct_by_day) / len(pct_by_day)) if pct_by_day else 0
        streak = 0
        for pct in reversed(pct_by_day):
            if pct >= 60:
                streak += 1
            else:
                break
        track_stats.append({
            "id": t["id"], "label": t["label"], "emoji": t["emoji"],
            "objective": t["objective"], "avg7DayCompletion": avg7,
            "todayCompletion": f"{pct_by_day[-1] if pct_by_day else 0}%",
            "streak": streak,
        })

    whoop = (
        supabase.table("whoop_daily")
        .select("*")
        .eq("user_id", user_id)
        .order("log_date", desc=True)
        .limit(1)
        .execute()
        .data
    )
    whoop_latest = whoop[0] if whoop else None

    today_journal = (
        supabase.table("journal_entries")
        .select("reflection, trigger_log, wins")
        .eq("user_id", user_id)
        .eq("entry_date", date.today().isoformat())
        .maybe_single()
        .execute()
        .data
    )

    return {
        "todayDate": date.today().isoformat(),
        "goal": profile.get("goal"),
        "currentWeight": profile.get("current_weight"),
        "targetWeight": profile.get("target_weight"),
        "selfSabotagePattern": profile.get("self_sabotage_pattern"),
        "whoop": whoop_latest,
        "tracks": track_stats,
        "todayJournal": today_journal,
    }


@router.post("/generate")
def generate_intel(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    today = date.today().isoformat()

    cached = (
        supabase.table("intel_cache")
        .select("payload")
        .eq("user_id", user.id)
        .eq("log_date", today)
        .maybe_single()
        .execute()
        .data
    )
    if cached:
        return cached["payload"]

    context = _build_context(supabase, user.id)
    message = _get_client().messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1000,
        system=INTEL_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": f"Here is my current data:\n{json.dumps(context, default=str)}\n\nGive me my daily intel report.",
        }],
    )
    text = next((b.text for b in message.content if b.type == "text"), "")
    clean = text.replace("```json", "").replace("```", "").strip()
    parsed = json.loads(clean)

    supabase.table("intel_cache").upsert(
        {"user_id": user.id, "log_date": today, "payload": parsed},
        on_conflict="user_id,log_date",
    ).execute()

    return parsed


@router.post("/refresh")
def refresh_intel(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Force a new Claude call, bypassing today's cache."""
    supabase.table("intel_cache").delete().eq("user_id", user.id).eq(
        "log_date", date.today().isoformat()
    ).execute()
    return generate_intel(user=user, supabase=supabase)
