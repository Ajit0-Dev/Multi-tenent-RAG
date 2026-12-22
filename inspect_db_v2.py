from sqlalchemy import create_engine, inspect
import os
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL=os.getenv("DATABASE_URL")

def inspect_db():
    print(f"Connecting to: {DATABASE_URL}")
    engine = create_engine(DATABASE_URL)
    inspector = inspect(engine)
    
    if 'documents' in inspector.get_table_names():
        columns = inspector.get_columns('documents')
        print("\nColumns in 'documents' table:")
        for column in columns:
            print(f"- {column['name']} ({column['type']})")
    else:
        print("\n'documents' table not found!")

if __name__ == "__main__":
    inspect_db()
