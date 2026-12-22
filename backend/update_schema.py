
from database import engine
from sqlalchemy import text

with engine.connect() as conn:
    print("Updating schema...")
    try:
        conn.execute(text('ALTER TABLE documents ADD COLUMN IF NOT EXISTS extracted_text TEXT'))
        print("Added extracted_text column.")
    except Exception as e:
        print(f"Note: extracted_text might already exist: {e}")
        
    try:
        conn.execute(text('ALTER TABLE documents ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT \'processing\''))
        print("Added status column.")
    except Exception as e:
        print(f"Note: status might already exist: {e}")
        
    conn.commit()
    print("Schema update complete.")
