
import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List

from database import get_db, DATABASE_URL
from models import User, Document, Project, UserRole, AIConfig
from auth import get_current_user
from schemas import DocumentResponse
from .projects import ensure_default_project

router = APIRouter(prefix="/api/projects/{project_id}/documents", tags=["Documents"])
UPLOAD_DIR = "uploads"

# File upload validation constants
# File upload validation constants
ALLOWED_EXTENSIONS = {'.pdf', '.txt', '.docx', '.doc', '.md', '.xlsx', '.xls'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

def validate_file(file: UploadFile) -> None:
    """Validate uploaded file for security and size constraints."""
    # Check file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"File type '{ext}' not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}")
    
    # Check file size
    file.file.seek(0, 2)  # Seek to end
    size = file.file.tell()
    file.file.seek(0)  # Reset to beginning
    
    if size > MAX_FILE_SIZE:
        raise HTTPException(400, f"File too large. Maximum size: {MAX_FILE_SIZE / (1024*1024):.0f}MB")
    
    if size == 0:
        raise HTTPException(400, "File is empty")

@router.get("/", response_model=List[DocumentResponse])
async def list_docs(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Map project_id 0 to default project
    if project_id == 0:
        proj = ensure_default_project(db, user)
        # We need to query using the actual project ID
        return db.query(Document).filter(Document.project_id == proj.id, Document.uploaded_by == user.id).all()
        
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj: raise HTTPException(404, "Project not found")
    
    # Check if user has access (admin, owner, or member)
    if user.role != UserRole.ADMIN and proj.admin_id != user.id:
        from models import ProjectMember
        is_member = db.query(ProjectMember).filter(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user.id
        ).first()
        if not is_member:
            raise HTTPException(403, "Access denied to this project")
    
    return db.query(Document).filter(Document.project_id == project_id).all()

@router.post("/", response_model=DocumentResponse)
async def upload_doc(project_id: int, is_temporary: bool = False, file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Map project_id 0 to default project
    if project_id == 0:
        proj = ensure_default_project(db, user)
        project_id = proj.id
    else:
        proj = db.query(Project).filter(Project.id == project_id).first()
        if not proj: raise HTTPException(404, "Project not found")
        
        # Check if user has access (admin, owner, or member)
        if user.role != UserRole.ADMIN and proj.admin_id != user.id:
            from models import ProjectMember
            is_member = db.query(ProjectMember).filter(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == user.id
            ).first()
            if not is_member:
                raise HTTPException(403, "Access denied to this project")
    
    # Validate file - FIXED: Now checks file type and size
    validate_file(file)
    
    project_dir = os.path.join(UPLOAD_DIR, f"project_{project_id}")
    os.makedirs(project_dir, exist_ok=True)
    
    path = os.path.join(project_dir, file.filename)
    with open(path, "wb") as f: shutil.copyfileobj(file.file, f)
    
    doc = Document(
        filename=file.filename, 
        file_path=path, 
        project_id=project_id, 
        uploaded_by=user.id, 
        file_size=os.path.getsize(path), 
        is_temporary=is_temporary,
        status="processing"
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    # RAG Ingestion
    try:
        from langchain_community.document_loaders import PyPDFLoader, TextLoader, Docx2txtLoader, UnstructuredMarkdownLoader
        from langchain_text_splitters import RecursiveCharacterTextSplitter
        
        loader = None
        if file.filename.endswith(".pdf"): 
            loader = PyPDFLoader(path)
        elif file.filename.endswith(".txt"): 
            loader = TextLoader(path)
        elif file.filename.endswith((".docx", ".doc")):
            loader = Docx2txtLoader(path)
        elif file.filename.endswith(".md"):
            loader = UnstructuredMarkdownLoader(path)
        
        if loader:
            raw_docs = loader.load()
            splits = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200).split_documents(raw_docs)
            
            # Store snippet for preview
            combined_text = " ".join([d.page_content for d in raw_docs[:3]])
            doc.extracted_text = combined_text[:10000] # Store first 10k chars for preview
            
            # Add metadata
            for s in splits:
                s.metadata["document_id"] = doc.id
                s.metadata["project_id"] = project_id
                s.metadata["user_id"] = user.id # User isolation
            
            # Get dynamic VectorDB
            config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
            from vectordb import get_embeddings_from_config, VectorDB
            embeddings = get_embeddings_from_config(config)
            dynamic_vdb = VectorDB(DATABASE_URL, embeddings=embeddings)
            
            dynamic_vdb.add_documents(splits)
            
            doc.chunk_count = len(splits)
            doc.status = "processed"
            db.commit()
            
    except Exception as e:
        print(f"Error processing document: {e}")
        doc.status = "failed"
        db.commit()
    
    return doc

@router.delete("/{doc_id}")
async def delete_doc(project_id: int, doc_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Map project_id 0 to default project
    effective_project_id = project_id
    if project_id == 0:
        proj = ensure_default_project(db, user)
        effective_project_id = proj.id
        
    doc = db.query(Document).filter(Document.id == doc_id, Document.project_id == effective_project_id).first()
    if not doc: raise HTTPException(404)
    
    # Delete from Vector DB - FIXED: Now actually deletes vectors
    try:
        config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
        from vectordb import get_embeddings_from_config
        embeddings = get_embeddings_from_config(config)
        dynamic_vdb = VectorDB(DATABASE_URL, embeddings=embeddings)
        dynamic_vdb.delete_documents({"document_id": doc_id})
        print(f"Deleted vectors for document {doc_id}")
    except Exception as e:
        print(f"Warning: Failed to delete vectors for document {doc_id}: {e}")
        # Continue with file deletion even if vector deletion fails
    
    # Delete physical file
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)
    
    db.delete(doc)
    db.commit()
    return {"status": "deleted"}


@router.patch("/{doc_id}")
async def rename_doc(project_id: int, doc_id: int, new_name: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Rename a document and optionally its physical file."""
    # Map project_id 0 to default project
    effective_project_id = project_id
    if project_id == 0:
        proj = ensure_default_project(db, user)
        effective_project_id = proj.id
        
    doc = db.query(Document).filter(Document.id == doc_id, Document.project_id == effective_project_id).first()
    if not doc: raise HTTPException(404, "Document not found")
    
    # Preserve extension
    ext = os.path.splitext(doc.filename)[1]
    clean_new_name = new_name if new_name.lower().endswith(ext.lower()) else new_name + ext
    
    # Rename physical file
    old_path = doc.file_path
    if os.path.exists(old_path):
        new_path = os.path.join(os.path.dirname(old_path), clean_new_name)
        try:
            os.rename(old_path, new_path)
            doc.file_path = new_path
        except Exception as e:
            print(f"Warning: Physical file rename failed: {e}")
            
    doc.filename = clean_new_name
    db.commit()
    db.refresh(doc)
    return doc
@router.delete("/cleanup-temporary")
async def cleanup_temporary_docs(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Delete all temporary documents for a project/user."""
    # Map project_id 0 to default project
    effective_project_id = project_id
    if project_id == 0:
        proj = ensure_default_project(db, user)
        effective_project_id = proj.id

    docs = db.query(Document).filter(
        Document.project_id == effective_project_id,
        Document.uploaded_by == user.id,
        Document.is_temporary == True
    ).all()
    
    count = 0
    for doc in docs:
        try:
            config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
            from vectordb import get_embeddings_from_config
            embeddings = get_embeddings_from_config(config)
            dynamic_vdb = VectorDB(DATABASE_URL, embeddings=embeddings)
            dynamic_vdb.delete_documents({"document_id": doc.id})
            if os.path.exists(doc.file_path):
                os.remove(doc.file_path)
            db.delete(doc)
            count += 1
        except Exception as e:
            print(f"Error deleting temp doc {doc.id}: {e}")
            
    db.commit()
    return {"status": "success", "deleted_count": count}
