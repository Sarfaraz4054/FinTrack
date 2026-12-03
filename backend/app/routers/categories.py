from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.models.category import Category
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate
from app.services.category_service import get_owned_category

router = APIRouter(
    prefix="/categories",
    tags=["Categories"],
    dependencies=[Depends(get_current_user), Depends(csrf_protect)],
)


def name_taken(db: Session, user_id: int, name: str, kind: str, exclude_id: int | None = None):
    stmt = select(Category.id).where(
        Category.user_id == user_id,
        func.lower(Category.name) == name.lower(),
        Category.type == kind,
    )
    if exclude_id:
        stmt = stmt.where(Category.id != exclude_id)
    return db.scalar(stmt) is not None


@router.get("", response_model=list[CategoryOut])
def list_categories(type: Literal["income", "expense"] | None = None,
                    db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stmt = select(Category).where(Category.user_id == user.id).order_by(Category.type, Category.name)
    if type:
        stmt = stmt.where(Category.type == type)
    return db.scalars(stmt).all()


@router.post("", response_model=CategoryOut, status_code=201)
def create_category(data: CategoryCreate, db: Session = Depends(get_db),
                    user: User = Depends(get_current_user)):
    if name_taken(db, user.id, data.name, data.type):
        raise HTTPException(status_code=409, detail="You already have a category with this name")
    category = Category(user_id=user.id, is_default=False, **data.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(category_id: int, data: CategoryUpdate, db: Session = Depends(get_db),
                    user: User = Depends(get_current_user)):
    category = get_owned_category(db, user.id, category_id)
    if name_taken(db, user.id, data.name, category.type, exclude_id=category.id):
        raise HTTPException(status_code=409, detail="You already have a category with this name")
    category.name, category.color, category.icon = data.name, data.color, data.icon
    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}", status_code=204)
def delete_category(category_id: int, db: Session = Depends(get_db),
                    user: User = Depends(get_current_user)):
    category = get_owned_category(db, user.id, category_id)
    if category.is_default:
        raise HTTPException(status_code=400, detail="Default categories cannot be deleted")
    in_use = db.scalar(select(func.count(Transaction.id)).where(Transaction.category_id == category.id))
    if in_use:
        raise HTTPException(status_code=409, detail="This category has transactions and cannot be deleted")
    db.delete(category)
    db.commit()
    return Response(status_code=204)
