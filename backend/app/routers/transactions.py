from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.dependencies.filters import get_filters
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.transaction import (TransactionCreate, TransactionOut, TransactionPage,
                                     TransactionUpdate)
from app.services import transaction_service as service
from app.services.transaction_service import TxFilters

router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"],
    dependencies=[Depends(get_current_user), Depends(csrf_protect)],
)


@router.post("", response_model=TransactionOut, status_code=201)
def create_transaction(data: TransactionCreate, db: Session = Depends(get_db),
                       user: User = Depends(get_current_user)):
    service.validate_category(db, user.id, data.category_id, data.type)
    tx = Transaction(user_id=user.id, **data.model_dump())
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx


@router.get("", response_model=TransactionPage)
def list_transactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    filters: TxFilters = Depends(get_filters),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return service.paginate(db, user.id, filters, page, page_size)


@router.get("/{transaction_id}", response_model=TransactionOut)
def get_transaction(transaction_id: int, db: Session = Depends(get_db),
                    user: User = Depends(get_current_user)):
    return service.get_owned_transaction(db, user.id, transaction_id)


@router.put("/{transaction_id}", response_model=TransactionOut)
def update_transaction(transaction_id: int, data: TransactionUpdate,
                       db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    tx = service.get_owned_transaction(db, user.id, transaction_id)
    service.validate_category(db, user.id, data.category_id, data.type)
    for field, value in data.model_dump().items():
        setattr(tx, field, value)
    db.commit()
    db.refresh(tx)
    return tx


@router.delete("/{transaction_id}", status_code=204)
def delete_transaction(transaction_id: int, db: Session = Depends(get_db),
                       user: User = Depends(get_current_user)):
    tx = service.get_owned_transaction(db, user.id, transaction_id)
    db.delete(tx)
    db.commit()
    return Response(status_code=204)
