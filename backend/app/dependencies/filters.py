from datetime import date
from decimal import Decimal
from typing import Literal

from fastapi import Query

from app.services.transaction_service import TxFilters


def get_filters(
    search: str | None = Query(None, max_length=100),
    type: Literal["income", "expense"] | None = None,
    category_id: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    min_amount: Decimal | None = Query(None, ge=0),
    max_amount: Decimal | None = Query(None, ge=0),
    sort: Literal["newest", "oldest", "highest", "lowest"] = "newest",
) -> TxFilters:
    return TxFilters(search, type, category_id, date_from, date_to, min_amount, max_amount, sort)
