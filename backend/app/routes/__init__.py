from fastapi import APIRouter

from . import admin, auth, chat, conversations

api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(conversations.router)
api_router.include_router(chat.router)

__all__ = ["api_router"]