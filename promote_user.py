
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import os
import sys
from dotenv import load_dotenv

# Add backend to path to import models
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from database import DATABASE_URL, Base
from models import User, UserRole

load_dotenv()

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)
db = SessionLocal()

try:
    user = db.query(User).filter(User.email == 'ajit@dekatc.com').first()
    if user:
        user.role = UserRole.ADMIN
        db.commit()
        print(f"Success: User '{user.email}' role updated to {user.role}")
    else:
        print("Error: User 'ajit@dekatc.com' not found.")
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()
