from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import os
import sys

# Add backend to path
sys.path.insert(0, os.path.join(os.getcwd(), 'backend'))

from models import User, Project, ProjectMember, Document, Conversation, ChatMessage
from database import engine, Base

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
db = SessionLocal()

print("⚠️ WARNING: This will clear ALL users and their related data.")
confirm = input("Are you sure? (y/n): ") if sys.stdin.isatty() else "y"

if confirm.lower() == 'y':
    try:
        # Clear all tables to be safe and avoid foreign key issues
        print("Clearing all tables...")
        # Order matters for deletion
        db.query(ChatMessage).delete()
        db.query(Conversation).delete()
        db.query(Document).delete()
        db.query(ProjectMember).delete()
        db.query(Project).delete()
        db.query(User).delete()
        
        db.commit()
        print("✅ Database cleared successfully.")
        print("Now restart the backend to re-seed the system admin and you can register fresh.")
    except Exception as e:
        db.rollback()
        print(f"❌ Error during clear: {e}")
else:
    print("Operation cancelled.")

db.close()
