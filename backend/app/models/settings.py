from sqlalchemy import Column, Integer, String, DateTime
from app.core.database import Base
from datetime import datetime
import os

OLLAMA_DEFAULT_MODEL = os.getenv("OLLAMA_DEFAULT_MODEL", "llama2")

class Settings(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    selected_model = Column(String(128), nullable=False, default=OLLAMA_DEFAULT_MODEL)
    # Legacy column kept for backward-compatibility in existing SQLite DBs
    model_name = Column(String(128), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def update_settings(self, selected_model):
        self.selected_model = selected_model
        self.model_name = selected_model
        self.updated_at = datetime.utcnow()