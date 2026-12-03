from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.utils import D, month_range
from app.models.budget import Budget
from app.models.transaction import Transaction
from app.schemas.budget import BudgetCreate
from app.services.category_service import get_owned_category

WARNING_PERCENT = 80


def budget_status(spent: Decimal, amount: Decimal) -> tuple[float, str]:
    """Return (percent_spent, status)."""
    if amount <= 0:
        return 0.0, "safe"
    percent = float(spent / amount * 100)
    if percent >= 100:
        status = "exceeded"
    elif percent >= WARNING_PERCENT:
        status = "warning"
    else:
        status = "safe"
    return round(percent, 1), status


def spent_in_month(db: Session, user_id: int, year: int, month: int,
                   category_id: int | None = None) -> Decimal:
    start, end = month_range(year, month)
    stmt = select(func.coalesce(func.sum(Transaction.amount), 0)).where(
        Transaction.user_id == user_id,
        Transaction.type == "expense",
        Transaction.transaction_date >= start,
        Transaction.transaction_date < end,
    )
    if category_id is not None:
        stmt = stmt.where(Transaction.category_id == category_id)
    return D(db.scalar(stmt))


def serialize_budget(db: Session, budget: Budget) -> dict:
    spent = spent_in_month(db, budget.user_id, budget.year, budget.month, budget.category_id)
    percent, status = budget_status(spent, budget.amount)
    return {
        "id": budget.id,
        "amount": budget.amount,
        "month": budget.month,
        "year": budget.year,
        "category_id": budget.category_id,
        "category": budget.category,
        "spent": spent,
        "remaining": budget.amount - spent,
        "percent_spent": percent,
        "status": status,
        "created_at": budget.created_at,
        "updated_at": budget.updated_at,
    }


def list_budgets(db: Session, user_id: int, year: int, month: int) -> list[dict]:
    budgets = db.scalars(
        select(Budget)
        .options(joinedload(Budget.category))
        .where(Budget.user_id == user_id, Budget.year == year, Budget.month == month)
        .order_by(Budget.category_id.is_(None).desc(), Budget.id)
    ).all()
    return [serialize_budget(db, b) for b in budgets]


def get_owned_budget(db: Session, user_id: int, budget_id: int) -> Budget:
    budget = db.scalar(
        select(Budget)
        .options(joinedload(Budget.category))
        .where(Budget.id == budget_id, Budget.user_id == user_id)
    )
    if budget is None:
        raise HTTPException(status_code=404, detail="Budget not found")
    return budget


def check_budget_rules(db: Session, user_id: int, data: BudgetCreate,
                       exclude_id: int | None = None) -> None:
    if data.category_id is not None:
        category = get_owned_category(db, user_id, data.category_id)
        if category.type != "expense":
            raise HTTPException(status_code=400, detail="Budgets can only be set for expense categories")
    stmt = select(Budget.id).where(
        Budget.user_id == user_id, Budget.year == data.year, Budget.month == data.month
    )
    if data.category_id is None:
        stmt = stmt.where(Budget.category_id.is_(None))
    else:
        stmt = stmt.where(Budget.category_id == data.category_id)
    if exclude_id:
        stmt = stmt.where(Budget.id != exclude_id)
    if db.scalar(stmt):
        raise HTTPException(status_code=409, detail="A budget for this category and month already exists")
