from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
from typing import cast

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(16), default="user")  # 'admin' or 'user'
    created_at = Column(DateTime, default=datetime.utcnow)

    conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    
    def check_role(self, role: str) -> bool:
        return cast(str, self.role) == role
        
    def set_role(self, role: str) -> None:
        self.role = role
        
    def set_password_hash(self, password_hash: str) -> None:
        self.password_hash = password_hash
        
    def get_password_hash(self) -> str:
        return cast(str, self.password_hash)