from datetime import date

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.models.budget import Budget
from app.models.user import User
from app.schemas.budget import BudgetCreate, BudgetOut
from app.services import budget_service as service

router = APIRouter(
    prefix="/budgets",
    tags=["Budgets"],
    dependencies=[Depends(get_current_user), Depends(csrf_protect)],
)


@router.post("", response_model=BudgetOut, status_code=201)
def create_budget(data: BudgetCreate, db: Session = Depends(get_db),
                  user: User = Depends(get_current_user)):
    service.check_budget_rules(db, user.id, data)
    budget = Budget(user_id=user.id, **data.model_dump())
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return service.serialize_budget(db, budget)


@router.get("", response_model=list[BudgetOut])
def list_budgets(month: int | None = Query(None, ge=1, le=12),
                 year: int | None = Query(None, ge=2000, le=2100),
                 db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    today = date.today()
    return service.list_budgets(db, user.id, year or today.year, month or today.month)


@router.get("/{budget_id}", response_model=BudgetOut)
def get_budget(budget_id: int, db: Session = Depends(get_db),
               user: User = Depends(get_current_user)):
    return service.serialize_budget(db, service.get_owned_budget(db, user.id, budget_id))


@router.put("/{budget_id}", response_model=BudgetOut)
def update_budget(budget_id: int, data: BudgetCreate, db: Session = Depends(get_db),
                  user: User = Depends(get_current_user)):
    budget = service.get_owned_budget(db, user.id, budget_id)
    service.check_budget_rules(db, user.id, data, exclude_id=budget.id)
    for field, value in data.model_dump().items():
        setattr(budget, field, value)
    db.commit()
    db.refresh(budget)
    return service.serialize_budget(db, budget)


@router.delete("/{budget_id}", status_code=204)
def delete_budget(budget_id: int, db: Session = Depends(get_db),
                  user: User = Depends(get_current_user)):
    db.delete(service.get_owned_budget(db, user.id, budget_id))
    db.commit()
    return Response(status_code=204)
