from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text as sql_text

from app.core.database import engine, Base
from app.core.config import JWT_SECRET
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.settings import Settings
from app.utils.db_utils import migrate_db
from app.utils.security import hash_password
from app.routes import api_router

# Create all tables
Base.metadata.create_all(bind=engine)

# FastAPI app
app = FastAPI(title="Local Chatbot API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers under unified API prefix
app.include_router(api_router)

@app.on_event("startup")
def on_startup():
    # Create all tables
    Base.metadata.create_all(bind=engine)
    migrate_db()
    # Bootstrap admin if not exists
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()
        if admin_user is None:
            admin_user = User(username="admin", password_hash=hash_password("admin"), role="admin")
            db.add(admin_user)
            db.commit()
        # Ensure settings row
        from app.utils.db_utils import get_settings
        get_settings(db)
    finally:
        db.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=7000)