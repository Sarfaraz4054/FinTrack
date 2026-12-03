import calendar
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.utils import D, month_range
from app.models.category import Category
from app.models.transaction import Transaction

ZERO = Decimal("0")


def savings_rate(income: Decimal, savings: Decimal) -> float:
    if income <= 0:
        return 0.0
    return round(float(savings / income * 100), 1)


def totals(db: Session, user_id: int, start: date | None = None,
           end: date | None = None) -> tuple[Decimal, Decimal]:
    """Return (income, expenses). `start` is inclusive, `end` is exclusive."""
    stmt = select(Transaction.type, func.coalesce(func.sum(Transaction.amount), 0)).where(
        Transaction.user_id == user_id
    )
    if start:
        stmt = stmt.where(Transaction.transaction_date >= start)
    if end:
        stmt = stmt.where(Transaction.transaction_date < end)
    rows = db.execute(stmt.group_by(Transaction.type)).all()
    by_type = {kind: D(total) for kind, total in rows}
    return by_type.get("income", ZERO), by_type.get("expense", ZERO)


def monthly_totals(db: Session, user_id: int, start: date, end: date) -> dict:
    """{(year, month): {"income": Decimal, "expense": Decimal}} for a date range."""
    year = func.extract("year", Transaction.transaction_date)
    month = func.extract("month", Transaction.transaction_date)
    rows = db.execute(
        select(year, month, Transaction.type, func.sum(Transaction.amount))
        .where(
            Transaction.user_id == user_id,
            Transaction.transaction_date >= start,
            Transaction.transaction_date < end,
        )
        .group_by(year, month, Transaction.type)
    ).all()
    data = defaultdict(lambda: {"income": ZERO, "expense": ZERO})
    for y, m, kind, total in rows:
        data[(int(y), int(m))][kind] = D(total)
    return data


def last_months(count: int, year: int, month: int) -> list[tuple[int, int]]:
    periods = []
    for _ in range(count):
        periods.append((year, month))
        month -= 1
        if month == 0:
            month, year = 12, year - 1
    return list(reversed(periods))


def summary(db: Session, user_id: int, year: int, month: int) -> dict:
    start, end = month_range(year, month)
    all_income, all_expense = totals(db, user_id)
    income, expense = totals(db, user_id, start, end)
    savings = income - expense
    return {
        "year": year,
        "month": month,
        "total_balance": all_income - all_expense,
        "income": income,
        "expenses": expense,
        "savings": savings,
        "savings_rate": savings_rate(income, savings),
    }


def monthly_overview(db: Session, user_id: int, count: int, year: int, month: int) -> list[dict]:
    periods = last_months(count, year, month)
    start = date(periods[0][0], periods[0][1], 1)
    _, end = month_range(*periods[-1])
    opening_income, opening_expense = totals(db, user_id, None, start)
    balance = opening_income - opening_expense  # money you had before the first month
    data = monthly_totals(db, user_id, start, end)
    result = []
    for y, m in periods:
        income, expense = data[(y, m)]["income"], data[(y, m)]["expense"]
        net = income - expense
        balance += net
        result.append({
            "year": y, "month": m, "label": f"{calendar.month_abbr[m]} {y}",
            "income": income, "expenses": expense, "net": net, "balance": balance,
        })
    return result


def category_breakdown(db: Session, user_id: int, tx_type: str, start: date, end: date) -> list[dict]:
    total_sum = func.sum(Transaction.amount)
    rows = db.execute(
        select(Category.id, Category.name, Category.color, Category.icon, total_sum)
        .select_from(Transaction)
        .join(Category, Transaction.category_id == Category.id)
        .where(
            Transaction.user_id == user_id,
            Transaction.type == tx_type,
            Transaction.transaction_date >= start,
            Transaction.transaction_date < end,
        )
        .group_by(Category.id, Category.name, Category.color, Category.icon)
        .order_by(total_sum.desc())
    ).all()
    grand_total = sum((D(r[4]) for r in rows), ZERO)
    return [
        {
            "category_id": r[0], "name": r[1], "color": r[2], "icon": r[3], "total": D(r[4]),
            "percent": round(float(D(r[4]) / grand_total * 100), 1) if grand_total else 0.0,
        }
        for r in rows
    ]


def recent_transactions(db: Session, user_id: int, limit: int):
    return db.scalars(
        select(Transaction)
        .options(joinedload(Transaction.category))
        .where(Transaction.user_id == user_id)
        .order_by(Transaction.transaction_date.desc(), Transaction.id.desc())
        .limit(limit)
    ).all()


def monthly_report(db: Session, user_id: int, year: int, month: int) -> dict:
    start, end = month_range(year, month)
    income, expense = totals(db, user_id, start, end)
    prev_year, prev_month = (year, month - 1) if month > 1 else (year - 1, 12)
    p_income, p_expense = totals(db, user_id, *month_range(prev_year, prev_month))
    savings = income - expense
    return {
        "year": year, "month": month,
        "income": income, "expenses": expense, "savings": savings,
        "savings_rate": savings_rate(income, savings),
        "previous": {"income": p_income, "expenses": p_expense, "savings": p_income - p_expense},
        "income_breakdown": category_breakdown(db, user_id, "income", start, end),
        "expense_breakdown": category_breakdown(db, user_id, "expense", start, end),
    }


def yearly_report(db: Session, user_id: int, year: int) -> dict:
    start, end = date(year, 1, 1), date(year + 1, 1, 1)
    data = monthly_totals(db, user_id, start, end)
    months, total_income, total_expense = [], ZERO, ZERO
    for m in range(1, 13):
        income, expense = data[(year, m)]["income"], data[(year, m)]["expense"]
        savings = income - expense
        months.append({
            "month": m, "label": calendar.month_abbr[m], "income": income,
            "expenses": expense, "savings": savings, "savings_rate": savings_rate(income, savings),
        })
        total_income += income
        total_expense += expense
    total_savings = total_income - total_expense
    return {
        "year": year, "income": total_income, "expenses": total_expense, "savings": total_savings,
        "savings_rate": savings_rate(total_income, total_savings), "months": months,
        "income_breakdown": category_breakdown(db, user_id, "income", start, end),
        "expense_breakdown": category_breakdown(db, user_id, "expense", start, end),
    }


def range_report(db: Session, user_id: int, date_from: date, date_to: date) -> dict:
    end = date_to + timedelta(days=1)  # date_to is inclusive for the user
    income, expense = totals(db, user_id, date_from, end)
    savings = income - expense
    return {
        "date_from": date_from, "date_to": date_to,
        "income": income, "expenses": expense, "savings": savings,
        "savings_rate": savings_rate(income, savings),
        "income_breakdown": category_breakdown(db, user_id, "income", date_from, end),
        "expense_breakdown": category_breakdown(db, user_id, "expense", date_from, end),
    }
