from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from database import get_db
from models import AIConfig, User, UserRole
from auth import get_current_user
from schemas import AIConfigCreate, AIConfigResponse

router = APIRouter(prefix="/api/config", tags=["Configuration"])

@router.get("/", response_model=AIConfigResponse)
async def get_ai_config(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Fetch the current active AI configuration."""
    config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
    if not config:
        # Return default values if no config exists yet but don't error as we can use defaults
        # or create a default one on the fly
        config = AIConfig(
            provider_name="Groq",
            llm_model="llama-3.1-8b-instant",
            embedding_provider="local",
            system_prompt="You are a helpful AI assistant."
        )
        # We don't necessarily save it yet, just return it as a model
        return AIConfigResponse.from_orm(config) if hasattr(AIConfigResponse, "from_orm") else config
    return config

@router.post("/", response_model=AIConfigResponse)
async def save_ai_config(config_in: AIConfigCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Save or update the AI configuration. Only Admins should ideally do this, but tracking permission here."""
    # Check if user is admin if we want to restrict
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only administrators can modify AI configurations.")

    # Deactivate existing active configs
    db.query(AIConfig).filter(AIConfig.is_active == True).update({"is_active": False})
    
    # Create new config
    db_config = AIConfig(**config_in.dict())
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    
    return db_config

@router.get("/history", response_model=List[AIConfigResponse])
async def get_config_history(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get history of configurations."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only administrators can view configuration history.")
    
    configs = db.query(AIConfig).order_by(AIConfig.created_at.desc()).all()
    return configs
