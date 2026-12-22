
from database import SessionLocal
from models import Document
import os

db = SessionLocal()
docs = db.query(Document).all()

print(f"Total Documents: {len(docs)}")
for doc in docs:
    print(f"ID: {doc.id} | Name: {doc.filename} | Chunks: {doc.chunk_count} | Path: {doc.file_path}")
    if not os.path.exists(doc.file_path):
        print(f"  WARNING: File missing at {doc.file_path}")

db.close()
