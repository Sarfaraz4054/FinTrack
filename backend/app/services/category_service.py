from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import Category

# (name, type, color, icon)
DEFAULT_CATEGORIES = [
    ("Salary", "income", "#16a34a", "briefcase"),
    ("Freelance", "income", "#0ea5e9", "laptop"),
    ("Business", "income", "#8b5cf6", "building"),
    ("Investments", "income", "#f59e0b", "trending-up"),
    ("Other income", "income", "#64748b", "coins"),
    ("Food", "expense", "#f97316", "utensils"),
    ("Transportation", "expense", "#0ea5e9", "car"),
    ("Shopping", "expense", "#ec4899", "shopping-bag"),
    ("Bills", "expense", "#eab308", "receipt"),
    ("Entertainment", "expense", "#8b5cf6", "film"),
    ("Healthcare", "expense", "#ef4444", "heart-pulse"),
    ("Education", "expense", "#6366f1", "graduation-cap"),
    ("Rent", "expense", "#14b8a6", "home"),
    ("Travel", "expense", "#06b6d4", "plane"),
    ("Other", "expense", "#64748b", "more-horizontal"),
]


def create_default_categories(db: Session, user_id: int) -> None:
    db.add_all(
        Category(name=name, type=kind, color=color, icon=icon, is_default=True, user_id=user_id)
        for name, kind, color, icon in DEFAULT_CATEGORIES
    )


def get_owned_category(db: Session, user_id: int, category_id: int) -> Category:
    category = db.scalar(
        select(Category).where(Category.id == category_id, Category.user_id == user_id)
    )
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return category
