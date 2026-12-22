import sqlalchemy
from database import engine

def update_schema():
    with engine.connect() as conn:
        print("Checking/Updating 'projects' table...")
        try:
            # Check if allowed_domains exists
            conn.execute(sqlalchemy.text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS allowed_domains TEXT;"))
            conn.commit()
            print("Ensured 'allowed_domains' in projects.")
        except Exception as e:
            print(f"Error updating projects: {e}")

        print("Checking/Updating 'conversations' table...")
        try:
            # Add session_id
            conn.execute(sqlalchemy.text("ALTER TABLE conversations ADD COLUMN IF NOT EXISTS session_id VARCHAR(255);"))
            # Make user_id nullable (In Postgres, it might already be, but usually we need to drop the constraint if it exists)
            # However, for now we just add session_id
            conn.execute(sqlalchemy.text("ALTER TABLE conversations ALTER COLUMN user_id DROP NOT NULL;"))
            conn.commit()
            print("Ensured 'session_id' in conversations and user_id is nullable.")
        except Exception as e:
            print(f"Error updating conversations: {e}")

if __name__ == "__main__":
    update_schema()
