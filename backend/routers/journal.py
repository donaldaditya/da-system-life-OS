from fastapi import APIRouter, Depends
from supabase import Client

from deps import CurrentUser, get_current_user, get_supabase
from models import JournalUpsert

router = APIRouter(prefix="/journal", tags=["journal"])


@router.get("")
def list_journal(
    limit: int = 5,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    result = (
        supabase.table("journal_entries")
        .select("*")
        .eq("user_id", user.id)
        .order("entry_date", desc=True)
        .limit(limit)
        .execute()
    )
    return result.data


@router.put("")
def upsert_journal(
    payload: JournalUpsert,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    fields = payload.model_dump()
    fields["entry_date"] = fields["entry_date"].isoformat()
    result = (
        supabase.table("journal_entries")
        .upsert({**fields, "user_id": user.id}, on_conflict="user_id,entry_date")
        .execute()
    )
    return result.data[0]
