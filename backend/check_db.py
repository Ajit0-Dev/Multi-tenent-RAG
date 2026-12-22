
from database import SessionLocal
from sqlalchemy import text

def check_schema():
    db = SessionLocal()
    try:
        # Check columns of agent_groups
        print("Checking agent_groups columns...")
        # Check columns of agent_groups (PostgreSQL)
        result = db.execute(text("""
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = 'agent_groups'
        """))
        columns = result.fetchall()
        for col in columns:
            print(col)

        
        # Check if rows exist
        result = db.execute(text("SELECT COUNT(*) FROM agent_groups"))
        print(f"Total groups: {result.scalar()}")
        
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_schema()
