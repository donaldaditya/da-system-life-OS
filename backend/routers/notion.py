import os

import httpx
from fastapi import APIRouter, Depends

from deps import CurrentUser, get_current_user

router = APIRouter(prefix="/notion", tags=["notion"])

NOTION_TOKEN = os.environ.get("NOTION_TOKEN")
NOTION_PAGE_ID = os.environ.get("NOTION_PAGE_ID")


@router.get("/page")
def get_page(user: CurrentUser = Depends(get_current_user)):
    """v1 scope: surface the configured Notion page as a clickable link + title,
    not a full content sync. Deeper two-way sync is a stretch goal, not v1."""
    if not NOTION_TOKEN or not NOTION_PAGE_ID:
        return {"configured": False}

    resp = httpx.get(
        f"https://api.notion.com/v1/pages/{NOTION_PAGE_ID}",
        headers={
            "Authorization": f"Bearer {NOTION_TOKEN}",
            "Notion-Version": "2022-06-28",
        },
    )
    resp.raise_for_status()
    data = resp.json()
    title_prop = next(iter(data.get("properties", {}).values()), {})
    title_parts = title_prop.get("title", []) if title_prop.get("type") == "title" else []
    title = "".join(p.get("plain_text", "") for p in title_parts) or "Notion page"

    return {
        "configured": True,
        "title": title,
        "url": data.get("url"),
        "last_edited": data.get("last_edited_time"),
    }
