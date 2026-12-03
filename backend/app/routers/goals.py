from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.models.goal import SavingsContribution, SavingsGoal
from app.models.user import User
from app.schemas.goal import (ContributionCreate, GoalCreate, GoalDetailOut, GoalOut,
                              GoalUpdate)
from app.services.goal_service import get_owned_goal, serialize_goal

router = APIRouter(
    prefix="/goals",
    tags=["Savings goals"],
    dependencies=[Depends(get_current_user), Depends(csrf_protect)],
)


@router.post("", response_model=GoalOut, status_code=201)
def create_goal(data: GoalCreate, db: Session = Depends(get_db),
                user: User = Depends(get_current_user)):
    goal = SavingsGoal(user_id=user.id, **data.model_dump())
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return serialize_goal(goal)


@router.get("", response_model=list[GoalOut])
def list_goals(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    goals = db.scalars(
        select(SavingsGoal).where(SavingsGoal.user_id == user.id).order_by(SavingsGoal.id.desc())
    ).all()
    return [serialize_goal(g) for g in goals]


@router.get("/{goal_id}", response_model=GoalDetailOut)
def get_goal(goal_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return serialize_goal(get_owned_goal(db, user.id, goal_id), include_contributions=True)


@router.put("/{goal_id}", response_model=GoalOut)
def update_goal(goal_id: int, data: GoalUpdate, db: Session = Depends(get_db),
                user: User = Depends(get_current_user)):
    goal = get_owned_goal(db, user.id, goal_id)
    for field, value in data.model_dump().items():
        setattr(goal, field, value)
    db.commit()
    db.refresh(goal)
    return serialize_goal(goal)


@router.delete("/{goal_id}", status_code=204)
def delete_goal(goal_id: int, db: Session = Depends(get_db),
                user: User = Depends(get_current_user)):
    db.delete(get_owned_goal(db, user.id, goal_id))
    db.commit()
    return Response(status_code=204)


@router.post("/{goal_id}/contributions", response_model=GoalOut, status_code=201)
def add_contribution(goal_id: int, data: ContributionCreate, db: Session = Depends(get_db),
                     user: User = Depends(get_current_user)):
    goal = get_owned_goal(db, user.id, goal_id)
    contribution = SavingsContribution(goal_id=goal.id, user_id=user.id, **data.model_dump())
    goal.current_amount = goal.current_amount + data.amount
    db.add(contribution)
    db.commit()
    db.refresh(goal)
    return serialize_goal(goal)
