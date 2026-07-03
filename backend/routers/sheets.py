import json
import os

from fastapi import APIRouter, Depends
from google.oauth2 import service_account
from googleapiclient.discovery import build

from deps import CurrentUser, get_current_user

router = APIRouter(prefix="/sheets", tags=["sheets"])

GOOGLE_SHEET_ID = os.environ.get("GOOGLE_SHEET_ID")
_creds_raw = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON")


def _get_service():
    if not _creds_raw:
        return None
    info = json.loads(_creds_raw) if _creds_raw.strip().startswith("{") else json.load(open(_creds_raw))
    creds = service_account.Credentials.from_service_account_info(
        info, scopes=["https://www.googleapis.com/auth/spreadsheets.readonly"]
    )
    return build("sheets", "v4", credentials=creds)


@router.get("/habits")
def get_habits(user: CurrentUser = Depends(get_current_user)):
    """On-demand pull ('Sync now' button in the frontend) is simpler for v1
    than running this on the same schedule as the Whoop job. Reads the DA
    tracker sheet's habit rows as-is — no writes, no cell formatting."""
    service = _get_service()
    if not service or not GOOGLE_SHEET_ID:
        return {"configured": False}

    result = (
        service.spreadsheets()
        .values()
        .get(spreadsheetId=GOOGLE_SHEET_ID, range="A1:Z100")
        .execute()
    )
    rows = result.get("values", [])
    if not rows:
        return {"configured": True, "rows": []}

    header, *body = rows
    return {"configured": True, "rows": [dict(zip(header, r)) for r in body]}
