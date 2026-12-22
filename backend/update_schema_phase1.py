import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'database.db')
if not os.path.exists(db_path):
    # Try one level up if in backend
    db_path = os.path.join(os.path.dirname(os.getcwd()), 'database.db')

def update_schema():
    conn = sqlite3.connect('database.db')
    cursor = conn.cursor()
    
    print("Updating 'projects' table...")
    try:
        cursor.execute("ALTER TABLE projects ADD COLUMN allowed_domains TEXT;")
        print("Added 'allowed_domains' to projects.")
    except sqlite3.OperationalError as e:
        print(f"Skipping projects update: {e}")

    print("Updating 'conversations' table...")
    try:
        # Check if session_id exists
        cursor.execute("PRAGMA table_info(conversations);")
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'session_id' not in columns:
            cursor.execute("ALTER TABLE conversations ADD COLUMN session_id TEXT;")
            print("Added 'session_id' to conversations.")
        
        # User ID is already nullable in SQLite unless explicitly NOT NULL
        # But for documentation/correctness we ensure it's not strictly enforced if needed
        # (SQLite ALTER TABLE doesn't support changing nullability easily, but it's usually nullable by default)
    except Exception as e:
        print(f"Error updating conversations: {e}")

    conn.commit()
    conn.close()
    print("Schema update complete.")

if __name__ == "__main__":
    update_schema()
