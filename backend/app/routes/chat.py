from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import httpx
from datetime import datetime

from app.schemas.conversation import MessageOut, SendMessageIn
from app.utils.security import get_current_user
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.core.database import get_db
from app.core.config import OLLAMA_BASE_URL, OLLAMA_DEFAULT_MODEL
from app.utils.db_utils import get_settings

router = APIRouter(prefix="/chat", tags=["Chat"])

@router.post("/send", response_model=MessageOut)
def send_message(payload: SendMessageIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Empty message")

    conversation: Optional[Conversation] = None
    if payload.conversation_id is not None:
        conversation = db.query(Conversation).filter(Conversation.id == payload.conversation_id, Conversation.user_id == current_user.id).first()
        if conversation is None:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        conversation = Conversation(user_id=current_user.id, title="Yeni Söhbət")
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    # Save user message
    user_msg = Message(conversation_id=conversation.id, role="user", content=payload.content)
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # Prepare history for Ollama
    history = (
        db.query(Message)
        .filter(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc())
        .all()
    )
    ollama_messages = [{"role": m.role, "content": m.content} for m in history]

    # Choose model from settings
    settings = get_settings(db)
    model_name = settings.selected_model or OLLAMA_DEFAULT_MODEL

    # Call Ollama
    try:
        with httpx.Client(base_url=OLLAMA_BASE_URL, timeout=60) as client:
            resp = client.post(
                "/api/chat",
                json={
                    "model": model_name,
                    "messages": ollama_messages,
                    "stream": False,
                },
            )
            if resp.status_code >= 400:
                raise HTTPException(status_code=500, detail=f"Ollama error: {resp.text}")
            data = resp.json()
            assistant_text = data.get("message", {}).get("content", "")
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Ollama serverə qoşulmaq mümkün olmadı. http://localhost:11434")

    if not assistant_text:
        assistant_text = "(Boş cavab)"

    # Save assistant message
    assistant_msg = Message(conversation_id=conversation.id, role="assistant", content=assistant_text)
    conversation.update_timestamp()

    db.add(assistant_msg)
    db.add(conversation)
    db.commit()
    db.refresh(assistant_msg)

    return assistant_msg