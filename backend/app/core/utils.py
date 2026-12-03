from datetime import date, datetime, timezone
from decimal import Decimal


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def D(value) -> Decimal:
    """Convert anything (None, int, float, Decimal) to a safe Decimal."""
    return Decimal(str(value)) if value is not None else Decimal("0")


def month_range(year: int, month: int) -> tuple[date, date]:
    """Return (first day of month, first day of NEXT month). End is exclusive."""
    start = date(year, month, 1)
    end = date(year + month // 12, month % 12 + 1, 1)
    return start, end
