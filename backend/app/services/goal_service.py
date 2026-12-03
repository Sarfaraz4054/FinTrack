from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.goal import SavingsGoal


def goal_progress(target: Decimal, current: Decimal) -> tuple[float, Decimal]:
    """Return (percent complete capped at 100, remaining amount never below 0)."""
    if target <= 0:
        return 0.0, Decimal("0")
    percent = min(float(current / target * 100), 100.0)
    remaining = max(target - current, Decimal("0"))
    return round(percent, 1), remaining


def serialize_goal(goal: SavingsGoal, include_contributions: bool = False) -> dict:
    percent, remaining = goal_progress(goal.target_amount, goal.current_amount)
    data = {
        "id": goal.id,
        "name": goal.name,
        "target_amount": goal.target_amount,
        "current_amount": goal.current_amount,
        "target_date": goal.target_date,
        "description": goal.description,
        "percent_complete": percent,
        "remaining_amount": remaining,
        "is_completed": goal.current_amount >= goal.target_amount,
        "created_at": goal.created_at,
        "updated_at": goal.updated_at,
    }
    if include_contributions:
        data["contributions"] = list(goal.contributions)
    return data


def get_owned_goal(db: Session, user_id: int, goal_id: int) -> SavingsGoal:
    goal = db.scalar(
        select(SavingsGoal).where(SavingsGoal.id == goal_id, SavingsGoal.user_id == user_id)
    )
    if goal is None:
        raise HTTPException(status_code=404, detail="Savings goal not found")
    return goal
