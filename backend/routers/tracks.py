from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from deps import CurrentUser, get_current_user, get_supabase
from models import TrackUpdate

router = APIRouter(prefix="/tracks", tags=["tracks"])


@router.get("")
def list_tracks(user: CurrentUser = Depends(get_current_user), supabase: Client = Depends(get_supabase)):
    tracks = (
        supabase.table("tracks")
        .select("*, tasks(*)")
        .eq("user_id", user.id)
        .order("sort_order")
        .execute()
    )
    return tracks.data


@router.patch("/{track_id}")
def update_track(
    track_id: str,
    payload: TrackUpdate,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    fields = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = supabase.table("tracks").update(fields).eq("id", track_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Track not found")
    return result.data[0]
