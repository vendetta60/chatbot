from pydantic import BaseModel

class SettingsOut(BaseModel):
    selected_model: str

    class Config:
        from_attributes = True

class SettingsUpdate(BaseModel):
    selected_model: str