from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.schemas.category import CategoryOut
from app.schemas.common import Money

TransactionType = Literal["income", "expense"]
PaymentMethod = Literal["cash", "card", "upi", "bank_transfer", "other"]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]


class TransactionCreate(BaseModel):
    title: Title
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    type: TransactionType
    category_id: int
    description: str | None = Field(default=None, max_length=500)
    transaction_date: date
    payment_method: PaymentMethod = "cash"


class TransactionUpdate(TransactionCreate):
    """PUT replaces the whole record, so it has the same fields as create."""


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    amount: Money
    type: str
    category_id: int
    category: CategoryOut
    description: str | None
    transaction_date: date
    payment_method: str
    created_at: datetime
    updated_at: datetime


class TransactionPage(BaseModel):
    items: list[TransactionOut]
    total: int
    page: int
    page_size: int
    pages: int
