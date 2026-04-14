from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class UserCreate(BaseModel):
    username: str
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    role: str

    class Config:
        from_attributes = True

class MeOut(BaseModel):
    id: int
    username: str
    role: str

    class Config:
        from_attributes = True

class PasswordResetIn(BaseModel):
    new_password: str