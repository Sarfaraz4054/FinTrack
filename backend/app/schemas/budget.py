from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.category import CategoryOut
from app.schemas.common import Money


class BudgetCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    month: int = Field(ge=1, le=12)
    year: int = Field(ge=2000, le=2100)
    category_id: int | None = None


class BudgetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    amount: Money
    month: int
    year: int
    category_id: int | None
    category: CategoryOut | None
    spent: Money
    remaining: Money
    percent_spent: float
    status: Literal["safe", "warning", "exceeded"]
    created_at: datetime
    updated_at: datetime
