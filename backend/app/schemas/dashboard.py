from datetime import date
from typing import Literal

from pydantic import BaseModel

from app.schemas.budget import BudgetOut
from app.schemas.common import Money


class SummaryOut(BaseModel):
    year: int
    month: int
    total_balance: Money
    income: Money
    expenses: Money
    savings: Money
    savings_rate: float


class MonthPoint(BaseModel):
    year: int
    month: int
    label: str
    income: Money
    expenses: Money
    net: Money
    balance: Money


class MonthlyOverviewOut(BaseModel):
    months: list[MonthPoint]


class CategoryTotal(BaseModel):
    category_id: int
    name: str
    color: str
    icon: str
    total: Money
    percent: float


class CategoryBreakdownOut(BaseModel):
    type: Literal["income", "expense"]
    total: Money
    items: list[CategoryTotal]


class PeriodTotals(BaseModel):
    income: Money
    expenses: Money
    savings: Money


class MonthlyReportOut(BaseModel):
    year: int
    month: int
    income: Money
    expenses: Money
    savings: Money
    savings_rate: float
    previous: PeriodTotals
    income_breakdown: list[CategoryTotal]
    expense_breakdown: list[CategoryTotal]
    budgets: list[BudgetOut]


class YearMonth(BaseModel):
    month: int
    label: str
    income: Money
    expenses: Money
    savings: Money
    savings_rate: float


class YearlyReportOut(BaseModel):
    year: int
    income: Money
    expenses: Money
    savings: Money
    savings_rate: float
    months: list[YearMonth]
    income_breakdown: list[CategoryTotal]
    expense_breakdown: list[CategoryTotal]


class RangeReportOut(BaseModel):
    date_from: date
    date_to: date
    income: Money
    expenses: Money
    savings: Money
    savings_rate: float
    income_breakdown: list[CategoryTotal]
    expense_breakdown: list[CategoryTotal]
