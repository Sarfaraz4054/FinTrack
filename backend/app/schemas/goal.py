from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.schemas.common import Money

GoalName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class GoalCreate(BaseModel):
    name: GoalName
    target_amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    current_amount: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    target_date: date | None = None
    description: str | None = Field(default=None, max_length=500)


class GoalUpdate(GoalCreate):
    """PUT replaces the whole goal."""


class ContributionCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    contribution_date: date = Field(default_factory=date.today)
    description: str | None = Field(default=None, max_length=300)


class ContributionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    goal_id: int
    amount: Money
    contribution_date: date
    description: str | None
    created_at: datetime


class GoalOut(BaseModel):
    id: int
    name: str
    target_amount: Money
    current_amount: Money
    target_date: date | None
    description: str | None
    percent_complete: float
    remaining_amount: Money
    is_completed: bool
    created_at: datetime
    updated_at: datetime


class GoalDetailOut(GoalOut):
    contributions: list[ContributionOut]
