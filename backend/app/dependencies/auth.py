import secrets

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.security import ACCESS_COOKIE, CSRF_COOKIE, decode_access_token
from app.database import get_db
from app.models.user import User

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = request.cookies.get(ACCESS_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    user_id = decode_access_token(token)
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return user


def csrf_protect(request: Request) -> None:
    """For POST/PUT/PATCH/DELETE: header must match the csrf cookie."""
    if request.method not in UNSAFE_METHODS:
        return
    cookie = request.cookies.get(CSRF_COOKIE)
    header = request.headers.get("X-CSRF-Token")
    if not cookie or not header or not secrets.compare_digest(cookie, header):
        raise HTTPException(status_code=403, detail="CSRF token missing or invalid")
