import os

import httpx
from fastapi import Depends, Header, HTTPException
from supabase import Client, create_client

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_ANON_KEY = os.environ["SUPABASE_ANON_KEY"]            # publishable key (sb_publishable_…)
SUPABASE_SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]  # secret key (sb_secret_…)

# Service-role client: bypasses RLS entirely. Only ever used inside admin routes
# and the Whoop/Sheets background jobs — never constructed from a user-supplied token.
service_client: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


class CurrentUser:
    def __init__(self, user_id: str, email: str | None, token: str):
        self.id = user_id
        self.email = email
        self.token = token


def get_current_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    """Verify the caller's Supabase access token by asking Supabase's auth server
    who it belongs to. Works with both HS256 legacy secrets and the new ECC/RSA
    signing keys, so we don't hard-code an algorithm or fetch JWKS ourselves."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.split(" ", 1)[1]

    resp = httpx.get(
        f"{SUPABASE_URL}/auth/v1/user",
        headers={"Authorization": f"Bearer {token}", "apikey": SUPABASE_ANON_KEY},
        timeout=10,
    )
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    data = resp.json()
    return CurrentUser(user_id=data["id"], email=data.get("email"), token=token)


def get_supabase(user: CurrentUser = Depends(get_current_user)) -> Client:
    """Anon-key client scoped to the calling user's JWT, so every query goes
    through Postgres RLS exactly as it would from the frontend."""
    client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
    client.postgrest.auth(user.token)
    return client


def get_admin_user(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    profile = (
        service_client.table("profiles")
        .select("role")
        .eq("id", user.id)
        .single()
        .execute()
    )
    if not profile.data or profile.data.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user
