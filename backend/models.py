from datetime import date, time
from typing import Literal

from pydantic import BaseModel


class OnboardingPayload(BaseModel):
    goal: str
    wake_time: time | None = None
    workout_hours_per_week: float | None = None
    track_keys: list[str]
    self_sabotage_pattern: str | None = None
    review_day: str


class TrackUpdate(BaseModel):
    label: str | None = None
    emoji: str | None = None
    objective: str | None = None
    milestone_1: str | None = None
    milestone_2: str | None = None
    milestone_3: str | None = None
    active: bool | None = None
    sort_order: int | None = None


class TaskCreate(BaseModel):
    label: str
    detail: str | None = None
    url: str | None = None
    frequency: Literal["daily", "weekly", "custom"] = "daily"
    sort_order: int = 0


class TaskUpdate(BaseModel):
    label: str | None = None
    detail: str | None = None
    url: str | None = None
    frequency: Literal["daily", "weekly", "custom"] | None = None
    sort_order: int | None = None


class TaskLogUpsert(BaseModel):
    task_id: str
    log_date: date
    done: bool


class JournalUpsert(BaseModel):
    entry_date: date
    trigger_log: str | None = None
    wins: str | None = None
    reflection: str | None = None
