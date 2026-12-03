import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (ACCESS_COOKIE, CSRF_COOKIE, create_access_token,
                               hash_password, verify_password)
from app.database import get_db
from app.dependencies.auth import csrf_protect, get_current_user
from app.models.user import User
from app.schemas.auth import (AuthResponse, ChangePasswordRequest, LoginRequest,
                              ProfileUpdate, RegisterRequest, UserOut)
from app.services.category_service import create_default_categories

router = APIRouter(prefix="/auth", tags=["Auth"])

# Checked when the email is unknown, so login takes the same time either way.
DUMMY_HASH = hash_password("not-a-real-password")


def set_auth_cookies(response: Response, user_id: int) -> str:
    csrf_token = secrets.token_urlsafe(32)
    options = dict(
        max_age=settings.access_token_expire_minutes * 60,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    response.set_cookie(ACCESS_COOKIE, create_access_token(user_id), **options)
    response.set_cookie(CSRF_COOKIE, csrf_token, **options)
    return csrf_token


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(data: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    if db.scalar(select(User.id).where(User.email == data.email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(name=data.name, email=data.email, hashed_password=hash_password(data.password))
    db.add(user)
    try:
        db.flush()  # gives the user an id without committing yet
        create_default_categories(db, user.id)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    db.refresh(user)
    return {"user": user, "csrf_token": set_auth_cookies(response, user.id)}


@router.post("/login", response_model=AuthResponse)
def login(data: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email))
    valid = verify_password(data.password, user.hashed_password if user else DUMMY_HASH)
    if user is None or not valid:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"user": user, "csrf_token": set_auth_cookies(response, user.id)}


@router.post("/logout")
def logout(response: Response):
    # No CSRF check here on purpose: the worst a forged logout can do is log you out.
    for name in (ACCESS_COOKIE, CSRF_COOKIE):
        response.delete_cookie(
            name, path="/", secure=settings.cookie_secure,
            httponly=True, samesite=settings.cookie_samesite,
        )
    return {"message": "Logged out"}


@router.get("/me", response_model=AuthResponse)
def me(request: Request, response: Response, user: User = Depends(get_current_user)):
    csrf_token = request.cookies.get(CSRF_COOKIE)
    if not csrf_token:
        csrf_token = set_auth_cookies(response, user.id)
    return {"user": user, "csrf_token": csrf_token}


@router.put("/me", response_model=UserOut, dependencies=[Depends(csrf_protect)])
def update_me(data: ProfileUpdate, db: Session = Depends(get_db),
              user: User = Depends(get_current_user)):
    user.name = data.name
    db.commit()
    db.refresh(user)
    return user


@router.post("/change-password", dependencies=[Depends(csrf_protect)])
def change_password(data: ChangePasswordRequest, db: Session = Depends(get_db),
                    user: User = Depends(get_current_user)):
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"message": "Password updated"}
