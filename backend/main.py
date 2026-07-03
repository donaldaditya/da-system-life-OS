import os
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from routers import admin, auth, intel, journal, notion, sheets, tasks, tracks, whoop  # noqa: E402

scheduler = BackgroundScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(whoop.pull_whoop_for_all_users, "cron", hour=6, minute=0)
    scheduler.start()
    yield
    scheduler.shutdown()


app = FastAPI(title="DA-System Tool 5 API", lifespan=lifespan)

FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tracks.router)
app.include_router(tasks.router)
app.include_router(journal.router)
app.include_router(intel.router)
app.include_router(whoop.router)
app.include_router(notion.router)
app.include_router(sheets.router)
app.include_router(admin.router)


@app.get("/health")
def health():
    return {"status": "ok"}
