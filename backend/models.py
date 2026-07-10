"""Pydantic v2 models for request validation and response shaping.

Request models carry only the fields a client may send (server controls ids,
timestamps, computed fields). Response models are intentionally permissive —
most endpoints return DB rows as dicts, which FastAPI serialises directly.
"""
from __future__ import annotations

from typing import Literal, Optional, List
from pydantic import BaseModel, Field

# ----------------------------------------------------------------------------- Habits
Frequency = Literal["daily", "days_of_week", "times_per_week", "monthly"]
HabitType = Literal["binary", "quant"]
Difficulty = Literal["easy", "medium", "hard"]


class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    icon: str = ""
    color: str = "#C2A868"
    difficulty: Difficulty = "easy"
    type: HabitType = "binary"
    target_value: float = 1
    unit: str = ""
    frequency_type: Frequency = "daily"
    frequency_days: str = ""          # CSV "0,2,4"
    target_count: int = 1
    start_date: Optional[str] = None  # defaults to today server-side


class HabitUpdate(BaseModel):
    name: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    difficulty: Optional[Difficulty] = None
    target_value: Optional[float] = None
    unit: Optional[str] = None
    frequency_type: Optional[Frequency] = None
    frequency_days: Optional[str] = None
    target_count: Optional[int] = None
    sort_order: Optional[int] = None
    archived_at: Optional[str] = None


class CheckinBody(BaseModel):
    date: Optional[str] = None                      # defaults to today
    value: Optional[float] = None                   # for quant; omitted => toggle binary
    status: Literal["completed", "skipped"] = "completed"
    note: str = ""


# ----------------------------------------------------------------------------- Vault
class VaultFundBody(BaseModel):
    amount: float = Field(gt=0)
    label: str = "Fund injection"


class VaultSpendBody(BaseModel):
    amount: float = Field(gt=0)
    label: str = "Reward spend"


class VaultRewardContractBody(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    cost: float = Field(gt=0)
    required_rank_level: int = Field(default=1, ge=1, le=4)


class VaultBossHabitBody(BaseModel):
    habit_id: str = Field(min_length=1)


class VaultComebackBody(BaseModel):
    note: str = "Recovery action completed"


# ----------------------------------------------------------------------------- Tasks
Quadrant = Literal["q1", "q2", "q3", "q4"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    quadrant: Quadrant = "q2"
    priority_label: Literal["H", "M", "L"] = "M"
    due_date: Optional[str] = None
    estimated_minutes: Optional[int] = None
    goal_id: Optional[str] = None
    recurrence_rule: str = ""


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    quadrant: Optional[Quadrant] = None
    priority_label: Optional[Literal["H", "M", "L"]] = None
    status: Optional[Literal["active", "completed", "overdue", "cancelled"]] = None
    due_date: Optional[str] = None
    estimated_minutes: Optional[int] = None
    goal_id: Optional[str] = None
    sort_order: Optional[int] = None


class SubtaskCreate(BaseModel):
    label: str = Field(min_length=1, max_length=200)


class SubtaskUpdate(BaseModel):
    label: Optional[str] = None
    done: Optional[bool] = None


class ScratchCreate(BaseModel):
    text: str = Field(min_length=1, max_length=200)


class ScratchUpdate(BaseModel):
    text: Optional[str] = None
    done: Optional[bool] = None


# ----------------------------------------------------------------------------- Goals
class KeyResult(BaseModel):
    name: str
    start_value: float = 0
    target_value: float = 100
    current_value: float = 0


class Milestone(BaseModel):
    name: str
    due_date: Optional[str] = None
    done: bool = False


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    framework: Literal["OKR", "SMART"] = "SMART"
    category: str = "Personal"
    start_date: Optional[str] = None
    target_date: Optional[str] = None
    color: str = "#C2A868"
    key_results: List[KeyResult] = []
    milestones: List[Milestone] = []
    habit_ids: List[str] = []


class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    status: Optional[Literal["active", "paused", "achieved", "abandoned"]] = None
    target_date: Optional[str] = None
    color: Optional[str] = None


# ----------------------------------------------------------------------------- Schedule
class BlockCreate(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    date: Optional[str] = None
    start_min: int = Field(ge=0, le=1440)
    end_min: int = Field(ge=0, le=1440)
    category: str = "Deep Work"
    color: str = "#C2A868"
    habit_id: Optional[str] = None
    task_id: Optional[str] = None


class BlockUpdate(BaseModel):
    label: Optional[str] = None
    start_min: Optional[int] = None
    end_min: Optional[int] = None
    category: Optional[str] = None
    color: Optional[str] = None
    adherence_confirmed: Optional[bool] = None


# ----------------------------------------------------------------------------- Calendar
class EventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    notes: str = ""
    start_datetime: str
    end_datetime: Optional[str] = None
    all_day: bool = False
    color_tag: str = "#C2A868"
    recurrence_rule: str = ""


class EventUpdate(BaseModel):
    title: Optional[str] = None
    notes: Optional[str] = None
    start_datetime: Optional[str] = None
    end_datetime: Optional[str] = None
    all_day: Optional[bool] = None
    color_tag: Optional[str] = None
