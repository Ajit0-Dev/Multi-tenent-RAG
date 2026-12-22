
"""
Multi-tenant RAG Backend API with Default Project Support.
Production-ready FastAPI application with JWT authentication, project management,
team collaboration, and document-scoped RAG chatbot.
"""
import os
import sys
import logging
from fastapi import FastAPI, Depends, Request, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import text
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
import asyncio


# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import init_db, get_db
from models import User, Project, UserRole
from auth import hash_password
from routers import auth, projects, documents, chat, conversations, config, agents, leads, voice, external, analytics


# Setup logging
logging.basicConfig(
    filename='backend_debug.log',
    level=logging.DEBUG,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Config
UPLOAD_DIR = "uploads"
DEFAULT_PROJECT_NAME = "DEFAULT"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def ensure_default_project_startup():
    """Ensure default project and admin exist."""
    db_gen = get_db()
    db = next(db_gen)
    try:
        default_project = db.query(Project).filter(Project.name == DEFAULT_PROJECT_NAME).first()
        if not default_project:
            system_admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
            if not system_admin:
                system_admin = User(
                    email="system@docuai.com",
                    password_hash=hash_password("SystemAdmin123!"),
                    full_name="System Administrator",
                    role=UserRole.ADMIN,
                    auth_provider="local"
                )
                db.add(system_admin)
                db.commit()
                db.refresh(system_admin)
            
            default_project = Project(
                name=DEFAULT_PROJECT_NAME,
                description="Default project workspace",
                admin_id=system_admin.id
            )
            db.add(default_project)
            db.commit()
            print("Default project created.")
    except Exception as e:
        logger.error(f"Startup error: {e}")
    finally:
        db.close()

async def cleanup_stale_sessions():
    """Background task to close inactive sessions and recover capacity every 10 minutes."""
    while True:
        try:
            await asyncio.sleep(600)  # Sleep for 10 minutes
            from database import get_db
            from models import Conversation, Agent
            db_gen = get_db()
            db = next(db_gen)
            try:
                # Find sessions active but no activity for 30 minutes
                timeout_limit = datetime.utcnow() - timedelta(minutes=30)
                stale_convs = db.query(Conversation).filter(
                    Conversation.session_active == True,
                    Conversation.updated_at < timeout_limit
                ).all()
                
                if stale_convs:
                    for conv in stale_convs:
                        conv.session_active = False
                        if conv.agent_id:
                            agent = db.query(Agent).filter(Agent.id == conv.agent_id).first()
                            if agent:
                                agent.current_chats = max(0, agent.current_chats - 1)
                    db.commit()
                    print(f"BACKGROUND CLEANUP: Closed {len(stale_convs)} inactive sessions.")
            finally:
                db.close()
        except Exception as e:
            print(f"Background cleanup error: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    try:
        logger.info("Initializing Database...")
        init_db()
        ensure_default_project_startup()
        
        # Start background cleanup task
        asyncio.create_task(cleanup_stale_sessions())

        # Safe column migrations (ALTER TABLE IF NOT EXISTS equivalent)
        db_gen = get_db()
        db = next(db_gen)
        try:
            safe_migrations = [
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS sub_title VARCHAR",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS business_goal TEXT",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS proactive_trigger_seconds INTEGER DEFAULT 30",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS escalation_after_messages INTEGER DEFAULT 4",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS tts_rate FLOAT DEFAULT 1.0",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS tts_pitch FLOAT DEFAULT 1.0",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS tts_volume FLOAT DEFAULT 1.0",
                "ALTER TABLE agent_questions ADD COLUMN IF NOT EXISTS parent_answer TEXT",
                "ALTER TABLE projects ADD COLUMN IF NOT EXISTS allowed_domains TEXT",
                "ALTER TABLE conversations ADD COLUMN IF NOT EXISTS session_id VARCHAR(255)",
                "ALTER TABLE conversations ALTER COLUMN user_id DROP NOT NULL",
                "ALTER TABLE conversations ADD COLUMN IF NOT EXISTS visitor_id INTEGER",
                
                # New Migration - Phase 3 (Visitor Tracking)
                """
                CREATE TABLE IF NOT EXISTS visitors (
                    id SERIAL PRIMARY KEY,
                    fingerprint VARCHAR(255) UNIQUE NOT NULL,
                    last_ip VARCHAR(50),
                    city VARCHAR(100),
                    country VARCHAR(100),
                    visit_count INTEGER DEFAULT 1,
                    first_seen TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                    last_seen TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS visitor_logs (
                    id SERIAL PRIMARY KEY,
                    visitor_id INTEGER NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
                    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
                    event_type VARCHAR(50) NOT NULL,
                    url VARCHAR(512),
                    metadata_json TEXT,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
                )
                """,

                # New Migration - Phase 2 (Agent Groups) - Refactored to User-Centric

                """
                CREATE TABLE IF NOT EXISTS agent_groups (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    description TEXT,
                    greeting_message TEXT,
                    fallback_message TEXT,
                    avatar_url VARCHAR(512),
                    working_hours TEXT,
                    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
                )
                """,
                "ALTER TABLE agent_groups ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE CASCADE",
                "ALTER TABLE agent_groups ADD COLUMN IF NOT EXISTS greeting_message TEXT",
                "ALTER TABLE agent_groups ADD COLUMN IF NOT EXISTS fallback_message TEXT",
                "ALTER TABLE agent_groups ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(512)",
                "ALTER TABLE agent_groups ADD COLUMN IF NOT EXISTS working_hours TEXT",
                "ALTER TABLE agent_groups ALTER COLUMN project_id DROP NOT NULL",

                # New Migration - Phase 1 (Agent Capacity & Status)
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT TRUE",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS max_capacity INTEGER DEFAULT 5",
                "ALTER TABLE agents ADD COLUMN IF NOT EXISTS current_chats INTEGER DEFAULT 0",

                # New Migration - Phase 1 (Conversation Link & Activity)
                "ALTER TABLE conversations ADD COLUMN IF NOT EXISTS group_id INTEGER REFERENCES agent_groups(id) ON DELETE SET NULL",
                "ALTER TABLE conversations ADD COLUMN IF NOT EXISTS session_active BOOLEAN DEFAULT TRUE",


                """
                CREATE TABLE IF NOT EXISTS agent_group_memberships (
                    id SERIAL PRIMARY KEY,
                    agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
                    group_id INTEGER NOT NULL REFERENCES agent_groups(id) ON DELETE CASCADE
                )
                """

            ]



            for sql in safe_migrations:
                try:
                    db.execute(text(sql))
                    db.commit()
                except Exception as col_err:
                    db.rollback()
                    logger.warning(f"Migration skipped (may already exist): {col_err}")
            logger.info("Column migrations complete.")
        finally:
            db.close()

    except Exception as e:
        logger.error(f"Critical error during startup: {e}")
    yield
    # Shutdown

from fastapi.responses import JSONResponse

app = FastAPI(title="DocuAI RAG API", version="3.0.0", lifespan=lifespan)

app.add_middleware(



    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(conversations.router)
app.include_router(config.router)
app.include_router(agents.router)
app.include_router(leads.router)
app.include_router(voice.router)
app.include_router(external.router)
app.include_router(analytics.router)


# Serve Uploads (Optional, for downloading files)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

@app.get("/")
def health(db: Session = Depends(get_db)):
    try:
        # Perform a simple query to check DB connection
        db.execute(text("SELECT 1"))
        return {
            "status": "online", 
            "service": "DocuAI RAG v3.0", 
            "database": "connected",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return JSONResponse(
            status_code=503,
            content={
                "status": "offline", 
                "service": "DocuAI RAG v3.0", 
                "database": "disconnected", 
                "error": str(e)
            }
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
