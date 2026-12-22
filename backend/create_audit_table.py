import os
import sys

# Add backend directory to path
sys.path.insert(0, os.path.join(os.getcwd(), 'backend'))

from database import engine, Base
import models

def create_table():
    print("Creating APIUsageLog table...")
    try:
        # This will create any missing tables defined in models
        # specifically APIUsageLog since it was just added to Base.metadata
        models.APIUsageLog.__table__.create(engine, checkfirst=True)
        print("Table 'api_usage_logs' created successfully.")
    except Exception as e:
        print(f"Error creating table: {e}")

if __name__ == "__main__":
    create_table()
