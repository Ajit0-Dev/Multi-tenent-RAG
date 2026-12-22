from backend.database import engine
from sqlalchemy import text
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate():
    with engine.connect() as conn:
        print("--- Checking Documents Table ---")
        try:
            # Check existing columns
            res = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name = 'documents';"))
            columns = [row[0] for row in res]
            print(f"Current columns: {', '.join(columns)}")
            
            # 1. Add 'is_temporary' if missing
            if "is_temporary" not in columns:
                print("Adding 'is_temporary' column...")
                conn.execute(text("ALTER TABLE documents ADD COLUMN is_temporary BOOLEAN DEFAULT FALSE NOT NULL;"))
                print("Successfully added 'is_temporary'.")
            
            # 2. Add 'filename' if missing (Note: Previous check showed it might be missing or wrongly named)
            if "filename" not in columns:
                print("Adding 'filename' column...")
                conn.execute(text("ALTER TABLE documents ADD COLUMN filename VARCHAR(255) NOT NULL DEFAULT 'unknown';"))
                print("Successfully added 'filename'.")
                
            # 3. Add 'file_path' if missing
            if "file_path" not in columns:
                print("Adding 'file_path' column...")
                conn.execute(text("ALTER TABLE documents ADD COLUMN file_path VARCHAR(512) NOT NULL DEFAULT '';"))
                print("Successfully added 'file_path'.")
            
            conn.commit()
            print("\n--- Migration Completed Successfully ---")
            
        except Exception as e:
            print(f"Migration error: {e}")
            conn.rollback()

if __name__ == "__main__":
    migrate()
