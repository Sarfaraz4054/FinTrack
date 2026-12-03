import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.dependencies.filters import get_filters
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.dashboard import MonthlyReportOut, RangeReportOut, YearlyReportOut
from app.services import dashboard_service as service
from app.services.budget_service import list_budgets
from app.services.transaction_service import TxFilters, build_query

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
    dependencies=[Depends(get_current_user), Depends(csrf_protect)],
)


@router.get("/monthly", response_model=MonthlyReportOut)
def monthly_report(year: int | None = Query(None, ge=2000, le=2100),
                   month: int | None = Query(None, ge=1, le=12),
                   db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    today = date.today()
    year, month = year or today.year, month or today.month
    report = service.monthly_report(db, user.id, year, month)
    report["budgets"] = list_budgets(db, user.id, year, month)
    return report


@router.get("/yearly", response_model=YearlyReportOut)
def yearly_report(year: int | None = Query(None, ge=2000, le=2100),
                  db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return service.yearly_report(db, user.id, year or date.today().year)


@router.get("/category", response_model=RangeReportOut)
def range_report(date_from: date, date_to: date, db: Session = Depends(get_db),
                 user: User = Depends(get_current_user)):
    if date_from > date_to:
        raise HTTPException(status_code=400, detail="date_from must not be after date_to")
    return service.range_report(db, user.id, date_from, date_to)


def csv_safe(value) -> str:
    text = "" if value is None else str(value)
    return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text


@router.get("/export")
def export_csv(filters: TxFilters = Depends(get_filters), db: Session = Depends(get_db),
               user: User = Depends(get_current_user)):
    stmt = build_query(user.id, filters).options(joinedload(Transaction.category))
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Date", "Title", "Type", "Category", "Amount", "Payment method", "Description"])
    for tx in db.scalars(stmt):
        writer.writerow([
            tx.transaction_date.isoformat(), csv_safe(tx.title), tx.type,
            csv_safe(tx.category.name), f"{tx.amount:.2f}", tx.payment_method,
            csv_safe(tx.description),
        ])
    filename = f"fintrack-transactions-{date.today().isoformat()}.csv"
    return Response(
        content="\ufeff" + buffer.getvalue(),  # BOM so Excel reads UTF-8 correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
