import os
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException  # noqa: F401
from fastapi.responses import RedirectResponse
from supabase import Client

from deps import CurrentUser, get_current_user, get_supabase, service_client

router = APIRouter(prefix="/whoop", tags=["whoop"])

WHOOP_CLIENT_ID = os.environ.get("WHOOP_CLIENT_ID")
WHOOP_CLIENT_SECRET = os.environ.get("WHOOP_CLIENT_SECRET")
WHOOP_REDIRECT_URI = os.environ.get("WHOOP_REDIRECT_URI")
FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")


def _require_config():
    if not (WHOOP_CLIENT_ID and WHOOP_CLIENT_SECRET and WHOOP_REDIRECT_URI):
        raise HTTPException(status_code=503, detail="Whoop integration not configured")


AUTHORIZE_URL = "https://api.prod.whoop.com/oauth/oauth2/auth"
TOKEN_URL = "https://api.prod.whoop.com/oauth/oauth2/token"
API_BASE = "https://api.prod.whoop.com/developer"

SCOPES = "read:recovery read:sleep read:workout read:cycles offline"


@router.get("/connect")
def connect(user: CurrentUser = Depends(get_current_user)):
    _require_config()
    params = {
        "response_type": "code",
        "client_id": WHOOP_CLIENT_ID,
        "redirect_uri": WHOOP_REDIRECT_URI,
        "scope": SCOPES,
        "state": user.id,
    }
    return RedirectResponse(f"{AUTHORIZE_URL}?{urlencode(params)}")


@router.get("/callback")
def callback(code: str, state: str):
    """state carries the Supabase user_id set in /connect. Whoop's redirect
    is a plain browser GET with no Authorization header, so this is the only
    way to know which user completed the OAuth flow."""
    resp = httpx.post(TOKEN_URL, data={
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": WHOOP_REDIRECT_URI,
        "client_id": WHOOP_CLIENT_ID,
        "client_secret": WHOOP_CLIENT_SECRET,
    })
    resp.raise_for_status()
    token = resp.json()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=token["expires_in"])

    service_client.table("whoop_tokens").upsert({
        "user_id": state,
        "access_token": token["access_token"],
        "refresh_token": token["refresh_token"],
        "expires_at": expires_at.isoformat(),
    }).execute()

    return RedirectResponse(f"{FRONTEND_ORIGIN}/lifeos?whoop=connected")


def _refresh_if_needed(token_row: dict) -> str:
    expires_at = datetime.fromisoformat(token_row["expires_at"])
    if expires_at - datetime.now(timezone.utc) > timedelta(minutes=5):
        return token_row["access_token"]

    resp = httpx.post(TOKEN_URL, data={
        "grant_type": "refresh_token",
        "refresh_token": token_row["refresh_token"],
        "client_id": WHOOP_CLIENT_ID,
        "client_secret": WHOOP_CLIENT_SECRET,
    })
    resp.raise_for_status()
    token = resp.json()
    new_expires_at = datetime.now(timezone.utc) + timedelta(seconds=token["expires_in"])

    service_client.table("whoop_tokens").update({
        "access_token": token["access_token"],
        "refresh_token": token.get("refresh_token", token_row["refresh_token"]),
        "expires_at": new_expires_at.isoformat(),
    }).eq("user_id", token_row["user_id"]).execute()

    return token["access_token"]


def pull_whoop_for_user(user_id: str) -> None:
    """Pulls latest recovery/sleep/cycle data for one user and upserts into
    whoop_daily. Called by the daily scheduled job in main.py, and usable
    standalone for a manual 'Sync now' trigger."""
    token_row = (
        service_client.table("whoop_tokens").select("*").eq("user_id", user_id).maybe_single().execute().data
    )
    if not token_row:
        return
    access_token = _refresh_if_needed(token_row)
    headers = {"Authorization": f"Bearer {access_token}"}

    recovery_resp = httpx.get(f"{API_BASE}/v1/recovery", headers=headers, params={"limit": 1})
    sleep_resp = httpx.get(f"{API_BASE}/v1/activity/sleep", headers=headers, params={"limit": 1})
    cycle_resp = httpx.get(f"{API_BASE}/v1/cycle", headers=headers, params={"limit": 1})

    recovery = (recovery_resp.json().get("records") or [{}])[0] if recovery_resp.status_code == 200 else {}
    sleep = (sleep_resp.json().get("records") or [{}])[0] if sleep_resp.status_code == 200 else {}
    cycle = (cycle_resp.json().get("records") or [{}])[0] if cycle_resp.status_code == 200 else {}

    score = recovery.get("score", {})
    sleep_score = sleep.get("score", {})
    cycle_score = cycle.get("score", {})

    log_date = datetime.now(timezone.utc).date().isoformat()
    service_client.table("whoop_daily").upsert({
        "user_id": user_id,
        "log_date": log_date,
        "recovery": score.get("recovery_score"),
        "hrv": score.get("hrv_rmssd_milli"),
        "sleep_hours": (sleep_score.get("stage_summary", {}).get("total_in_bed_time_milli", 0) or 0) / 3_600_000,
        "strain": cycle_score.get("strain"),
        "rhr": score.get("resting_heart_rate"),
    }, on_conflict="user_id,log_date").execute()


def pull_whoop_for_all_users() -> None:
    rows = service_client.table("whoop_tokens").select("user_id").execute().data
    for row in rows:
        try:
            pull_whoop_for_user(row["user_id"])
        except Exception as e:  # noqa: BLE001 — one user's failure shouldn't stop the batch
            print(f"[whoop] pull failed for {row['user_id']}: {e}")


@router.post("/sync")
def sync_now(user: CurrentUser = Depends(get_current_user)):
    pull_whoop_for_user(user.id)
    return {"ok": True}


@router.get("/status")
def status(user: CurrentUser = Depends(get_current_user)):
    row = (
        service_client.table("whoop_tokens").select("user_id").eq("user_id", user.id).maybe_single().execute().data
    )
    return {"connected": row is not None}
