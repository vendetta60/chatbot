from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import httpx
from datetime import datetime

from app.schemas.user import UserCreate, UserOut, PasswordResetIn
from app.schemas.settings import SettingsOut, SettingsUpdate
from app.utils.security import get_current_user, hash_password
from app.models.user import User
from app.core.database import get_db
from app.core.config import OLLAMA_BASE_URL
from app.utils.db_utils import get_settings
from app.models.settings import Settings

router = APIRouter(prefix="/admin", tags=["Admin"])

# Admin: manage users
@router.post("/users", response_model=UserOut)
def create_user(user_in: UserCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin can create users")

    existing = db.query(User).filter(User.username == user_in.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")

    user = User(username=user_in.username, password_hash=hash_password(user_in.password), role="user")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.get("/users", response_model=List[UserOut])
def list_users(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin")
    return db.query(User).order_by(User.created_at.desc()).all()

@router.put("/users/{user_id}/role", response_model=UserOut)
def update_user_role(user_id: int, role: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin")
    if role not in ("admin", "user"):
        raise HTTPException(status_code=400, detail="Invalid role")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.set_role(role)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.put("/users/{user_id}/password", response_model=UserOut)
def admin_reset_password(user_id: int, payload: PasswordResetIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin")
    if not payload.new_password or len(payload.new_password) < 4:
        raise HTTPException(status_code=400, detail="Password too short")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.set_password_hash(hash_password(payload.new_password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.post("/users/{user_id}/password", response_model=UserOut)
def admin_reset_password_post(user_id: int, payload: PasswordResetIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return admin_reset_password(user_id, payload, current_user, db)

@router.get("/settings", response_model=SettingsOut)
def get_admin_settings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin")
    settings = get_settings(db)
    return settings

@router.put("/settings", response_model=SettingsOut)
def update_admin_settings(update: SettingsUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin")
    settings = get_settings(db)
    settings.update_settings(update.selected_model)
    db.add(settings)
    db.commit()
    db.refresh(settings)
    return settings

@router.get("/models", response_model=List[str])
def list_ollama_models(current_user: User = Depends(get_current_user)):
    if not current_user.check_role("admin"):
        raise HTTPException(status_code=403, detail="Only admin")
    try:
        with httpx.Client(base_url=OLLAMA_BASE_URL, timeout=10) as client:
            resp = client.get("/api/tags")
            resp.raise_for_status()
            data = resp.json()
            return [m.get("name") for m in data.get("models", []) if m.get("name")]
    except httpx.RequestError:
        return []