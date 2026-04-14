from sqlalchemy import text as sql_text
from app.core.database import engine
from app.models.settings import Settings, OLLAMA_DEFAULT_MODEL
from sqlalchemy.orm import Session

def migrate_db():
    # Ensure settings table has selected_model column; copy from legacy model_name if present
    with engine.begin() as conn:
        cols = conn.execute(sql_text("PRAGMA table_info(settings)")).fetchall()
        col_names = [row[1] for row in cols]
        if "selected_model" not in col_names:
            conn.execute(sql_text("ALTER TABLE settings ADD COLUMN selected_model VARCHAR(128) NOT NULL DEFAULT '" + OLLAMA_DEFAULT_MODEL + "'"))
            if "model_name" in col_names:
                conn.execute(sql_text("UPDATE settings SET selected_model = COALESCE(model_name, selected_model)"))
        # Some old DBs may miss legacy model_name but declare NOT NULL. Add it nullable and fill from selected_model.
        if "model_name" not in col_names:
            conn.execute(sql_text("ALTER TABLE settings ADD COLUMN model_name VARCHAR(128)"))
            conn.execute(sql_text("UPDATE settings SET model_name = COALESCE(model_name, selected_model)"))

def get_settings(db: Session) -> Settings:
    settings = db.query(Settings).first()
    if settings is None:
        settings = Settings(selected_model=OLLAMA_DEFAULT_MODEL, model_name=OLLAMA_DEFAULT_MODEL)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings