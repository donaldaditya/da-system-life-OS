from fastapi import APIRouter, Depends
from supabase import Client

from deps import CurrentUser, get_current_user, get_supabase
from models import OnboardingPayload
from seed_catalog import seed_tracks_for_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/me")
def get_me(user: CurrentUser = Depends(get_current_user), supabase: Client = Depends(get_supabase)):
    result = supabase.table("profiles").select("*").eq("id", user.id).single().execute()
    return result.data


@router.post("/onboarding")
def complete_onboarding(
    payload: OnboardingPayload,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    supabase.table("profiles").update({
        "goal": payload.goal,
        "wake_time": payload.wake_time.isoformat() if payload.wake_time else None,
        "workout_hours_per_week": payload.workout_hours_per_week,
        "self_sabotage_pattern": payload.self_sabotage_pattern,
        "review_day": payload.review_day,
        "onboarded": True,
    }).eq("id", user.id).execute()

    seed_tracks_for_user(supabase, user.id, payload.track_keys)

    return {"ok": True}
