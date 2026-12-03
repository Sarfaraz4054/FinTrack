from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from math import ceil

from fastapi import HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.category import Category
from app.models.transaction import Transaction


@dataclass
class TxFilters:
    search: str | None = None
    type: str | None = None
    category_id: int | None = None
    date_from: date | None = None
    date_to: date | None = None
    min_amount: Decimal | None = None
    max_amount: Decimal | None = None
    sort: str = "newest"


SORT_OPTIONS = {
    "newest": (Transaction.transaction_date.desc(), Transaction.id.desc()),
    "oldest": (Transaction.transaction_date.asc(), Transaction.id.asc()),
    "highest": (Transaction.amount.desc(), Transaction.id.desc()),
    "lowest": (Transaction.amount.asc(), Transaction.id.asc()),
}


def build_query(user_id: int, f: TxFilters):
    stmt = select(Transaction).where(Transaction.user_id == user_id)
    if f.search and f.search.strip():
        text = f.search.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{text}%"
        stmt = stmt.where(
            or_(
                Transaction.title.ilike(pattern, escape="\\"),
                Transaction.description.ilike(pattern, escape="\\"),
            )
        )
    if f.type:
        stmt = stmt.where(Transaction.type == f.type)
    if f.category_id:
        stmt = stmt.where(Transaction.category_id == f.category_id)
    if f.date_from:
        stmt = stmt.where(Transaction.transaction_date >= f.date_from)
    if f.date_to:
        stmt = stmt.where(Transaction.transaction_date <= f.date_to)
    if f.min_amount is not None:
        stmt = stmt.where(Transaction.amount >= f.min_amount)
    if f.max_amount is not None:
        stmt = stmt.where(Transaction.amount <= f.max_amount)
    return stmt.order_by(*SORT_OPTIONS[f.sort])


def paginate(db: Session, user_id: int, filters: TxFilters, page: int, page_size: int) -> dict:
    stmt = build_query(user_id, filters)
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    items = db.scalars(
        stmt.options(joinedload(Transaction.category))
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, ceil(total / page_size)),
    }


def get_owned_transaction(db: Session, user_id: int, transaction_id: int) -> Transaction:
    tx = db.scalar(
        select(Transaction)
        .options(joinedload(Transaction.category))
        .where(Transaction.id == transaction_id, Transaction.user_id == user_id)
    )
    if tx is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return tx


def validate_category(db: Session, user_id: int, category_id: int, tx_type: str) -> Category:
    """The category must belong to this user and match income/expense."""
    category = db.scalar(
        select(Category).where(Category.id == category_id, Category.user_id == user_id)
    )
    if category is None:
        raise HTTPException(status_code=400, detail="Category does not exist")
    if category.type != tx_type:
        raise HTTPException(
            status_code=400, detail=f"Category '{category.name}' is for {category.type}, not {tx_type}"
        )
    return category
