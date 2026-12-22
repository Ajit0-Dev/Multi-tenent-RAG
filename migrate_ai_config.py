
import sqlalchemy
from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    POSTGRES_USER = os.getenv("POSTGRES_USER", "DocuAi")
    POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "")
    POSTGRES_DB = os.getenv("POSTGRES_DB", "DocuAi_db")
    POSTGRES_HOST = os.getenv("POSTGRES_HOST", "localhost")
    POSTGRES_PORT = os.getenv("POSTGRES_PORT", "5432")
    DATABASE_URL = f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"

def migrate():
    engine = create_engine(DATABASE_URL)
    try:
        with engine.connect() as conn:
            # Check if column exists
            result = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='ai_configs' AND column_name='embedding_api_key'"))
            if not result.fetchone():
                print("Adding 'embedding_api_key' column to 'ai_configs' table...")
                conn.execute(text("ALTER TABLE ai_configs ADD COLUMN embedding_api_key VARCHAR(255)"))
                conn.commit()
                print("Migration successful.")
            else:
                print("Column 'embedding_api_key' already exists.")
    except Exception as e:
        print(f"Migration failed: {e}")
        print("\nIMPORTANT: Please ensure your PostgreSQL database is running.")

if __name__ == "__main__":
    migrate()
