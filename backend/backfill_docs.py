
from database import SessionLocal
from models import Document, AIConfig
from langchain_community.document_loaders import PyPDFLoader, TextLoader, Docx2txtLoader, UnstructuredMarkdownLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
import os

db = SessionLocal()
config = db.query(AIConfig).filter(AIConfig.is_active == True).first()

docs = db.query(Document).all()

for doc in docs:
    if not doc.extracted_text or doc.status != "processed":
        print(f"Processing ID {doc.id}: {doc.filename}...")
        path = doc.file_path
        # Fix path if it's relative
        if not os.path.isabs(path):
            path = os.path.join(os.getcwd(), path)
            
        if not os.path.exists(path):
            print(f"  FAILED: File missing at {path}")
            doc.status = "failed"
            continue
            
        try:
            loader = None
            if doc.filename.lower().endswith(".pdf"): loader = PyPDFLoader(path)
            elif doc.filename.lower().endswith(".txt"): loader = TextLoader(path)
            elif doc.filename.lower().endswith((".docx", ".doc")): loader = Docx2txtLoader(path)
            
            if loader:
                raw_docs = loader.load()
                combined_text = " ".join([d.page_content for d in raw_docs[:3]])
                # Clean surrogates and other non-encodable chars
                clean_text = combined_text.encode('utf-8', 'ignore').decode('utf-8')
                doc.extracted_text = clean_text[:10000]
                doc.status = "processed"
                print(f"  SUCCESS: Extracted {len(doc.extracted_text)} chars")
            else:
                print(f"  SKIPPED: No loader for {doc.filename}")
                doc.status = "failed"
        except Exception as e:
            print(f"  ERROR: {e}")
            doc.status = "failed"

db.commit()
db.close()
print("Backfill complete.")
