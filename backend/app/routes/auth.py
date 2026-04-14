from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List

from app.schemas.token import Token
from app.schemas.user import UserCreate, UserOut, MeOut
from app.utils.security import verify_password, hash_password, create_access_token, get_current_user
from app.models.user import User
from app.core.database import get_db

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/token", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.get_password_hash()):
        raise HTTPException(status_code=400, detail="Username or password incorrect")

    access_token = create_access_token({"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=MeOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user