import os

from fastapi import Depends, Header, HTTPException, status
from jose import JWTError, jwt
from supabase import Client, create_client

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_ANON_KEY = os.environ["SUPABASE_ANON_KEY"]
SUPABASE_SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
SUPABASE_JWT_SECRET = os.environ["SUPABASE_JWT_SECRET"]

# Anon-key client: respects RLS, used for all normal per-user reads/writes.
# The client authenticates as the calling user via postgrest's Authorization header,
# set per-request in get_supabase() below, so RLS policies apply exactly as if the
# frontend had called Supabase directly.
_anon_client: Client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

# Service-role client: bypasses RLS entirely. Only ever used inside admin routes
# and the Whoop/Sheets background jobs — never constructed from a user-supplied token.
service_client: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


def _decode_token(token: str) -> dict:
    try:
        return jwt.decode(
            token,
            SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
        )
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


class CurrentUser:
    def __init__(self, user_id: str, email: str | None, token: str):
        self.id = user_id
        self.email = email
        self.token = token


def get_current_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.split(" ", 1)[1]
    payload = _decode_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Token missing subject")
    return CurrentUser(user_id=user_id, email=payload.get("email"), token=token)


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
