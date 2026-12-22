
from database import engine, Base
from models import User, Project, Document, Conversation, ChatMessage, ProjectMember, AIConfig, Agent, AgentQuestion, AgentProject, Lead, APIKey

def migrate():
    print("Initializing database migration for Phase 5...")
    try:
        # This will create any missing tables (like api_keys)
        Base.metadata.create_all(bind=engine)
        print("Database migration completed successfully. 'api_keys' table is ready.")
    except Exception as e:
        print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
