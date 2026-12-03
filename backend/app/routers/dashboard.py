from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.models.user import User
from app.schemas.dashboard import CategoryBreakdownOut, MonthlyOverviewOut, SummaryOut
from app.schemas.transaction import TransactionOut
from app.services import dashboard_service as service
from app.core.utils import month_range

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
    dependencies=[Depends(get_current_user), Depends(csrf_protect)],
)

YearQuery = Query(None, ge=2000, le=2100)
MonthQuery = Query(None, ge=1, le=12)


def pick_period(year: int | None, month: int | None) -> tuple[int, int]:
    today = date.today()
    return year or today.year, month or today.month


@router.get("/summary", response_model=SummaryOut)
def get_summary(year: int | None = YearQuery, month: int | None = MonthQuery,
                db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return service.summary(db, user.id, *pick_period(year, month))


@router.get("/monthly-overview", response_model=MonthlyOverviewOut)
def get_monthly_overview(months: int = Query(6, ge=1, le=24), year: int | None = YearQuery,
                         month: int | None = MonthQuery, db: Session = Depends(get_db),
                         user: User = Depends(get_current_user)):
    y, m = pick_period(year, month)
    return {"months": service.monthly_overview(db, user.id, months, y, m)}


@router.get("/category-breakdown", response_model=CategoryBreakdownOut)
def get_category_breakdown(type: Literal["income", "expense"] = "expense",
                           year: int | None = YearQuery, month: int | None = MonthQuery,
                           db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    start, end = month_range(*pick_period(year, month))
    items = service.category_breakdown(db, user.id, type, start, end)
    return {"type": type, "total": sum((i["total"] for i in items), 0), "items": items}


@router.get("/recent-transactions", response_model=list[TransactionOut])
def get_recent_transactions(limit: int = Query(5, ge=1, le=50), db: Session = Depends(get_db),
                            user: User = Depends(get_current_user)):
    return service.recent_transactions(db, user.id, limit)
