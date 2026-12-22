
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

from database import get_db
from models import User, Project, ProjectMember, Document, UserRole, APIKey, APIUsageLog

from auth import get_current_user, hash_api_key
from schemas import ProjectCreate, ProjectResponse, ProjectUpdate, APIKeyCreate, APIKeyResponse, APIKeyCreated
import secrets

router = APIRouter(prefix="/api/projects", tags=["Projects"])

DEFAULT_PROJECT_NAME = "DEFAULT"
COMPANY_KNOWLEDGE_PROJECT_NAME = "COMPANY_KNOWLEDGE"

def ensure_default_project(db: Session, user: User) -> Project:
    default_project = db.query(Project).filter(Project.name == DEFAULT_PROJECT_NAME, Project.admin_id == user.id).first()
    if not default_project:
         # Create a default project for random documents
         default_project = Project(
             name=DEFAULT_PROJECT_NAME, 
             description="Default workspace for random documents and uploads.",
             admin_id=user.id
         )
         db.add(default_project)
         db.commit()
         db.refresh(default_project)
    return default_project

def ensure_company_project(db: Session) -> Project:
    """Ensure the global company knowledge project exists."""
    # Search for an admin user to own this project
    admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
    if not admin:
        # Fallback to first user or raise error if really needed
        # For robustness, we search for any user if no admin exists
        admin = db.query(User).first()
    
    if not admin:
        # This shouldn't happen in a running app with users
        raise HTTPException(status_code=500, detail="No admin or user found to own company knowledge project")

    company_project = db.query(Project).filter(Project.name == COMPANY_KNOWLEDGE_PROJECT_NAME).first()
    if not company_project:
        company_project = Project(
            name=COMPANY_KNOWLEDGE_PROJECT_NAME,
            description="Global knowledge base for Real IT Solutions. Information here is accessible by the company assistant.",
            admin_id=admin.id
        )
        db.add(company_project)
        db.commit()
        db.refresh(company_project)
    return company_project

@router.get("/", response_model=List[ProjectResponse])
async def list_projects(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role == UserRole.ADMIN:
        projects = db.query(Project).all()
    else:
        member_project_ids = db.query(ProjectMember.project_id).filter(ProjectMember.user_id == user.id).all()
        member_project_ids = [p[0] for p in member_project_ids]
        projects = db.query(Project).filter(
            (Project.admin_id == user.id) | (Project.id.in_(member_project_ids))
        ).all()
        
        # Ensure default project visibility if needed, or handle per business logic
        # For now, simplistic approach
    
    result = []
    for p in projects:
        resp = ProjectResponse.from_orm(p)
        resp.document_count = db.query(func.count(Document.id)).filter(Document.project_id == p.id).scalar()
        result.append(resp)
    return result

@router.post("/", response_model=ProjectResponse)
async def create_project(data: ProjectCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    p = Project(name=data.name, description=data.description, admin_id=user.id)
    db.add(p)
    db.commit()
    db.refresh(p)
    return p

@router.delete("/{project_id}")
async def delete_project(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    p = db.query(Project).filter(Project.id == project_id, Project.admin_id == user.id).first()
    if not p: raise HTTPException(404, "Project not found")
    if p.name == DEFAULT_PROJECT_NAME: raise HTTPException(400, "Cannot delete default project")
    
    # Clean up Vector Store - FIXED: Now actually deletes vectors
    try:
        from database import DATABASE_URL
        from vectordb import VectorDB
        vdb = VectorDB(DATABASE_URL)
        vdb.delete_documents({"project_id": project_id})
        print(f"Deleted vectors for project {project_id}")
    except Exception as e:
        print(f"Warning: Failed to delete vectors for project {project_id}: {e}")
        # Continue with project deletion even if vector deletion fails
    
    db.delete(p)
    db.commit()
    return {"status": "project deleted"}

@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: int, data: ProjectUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Update project details including allowed domains for security."""
    p = db.query(Project).filter(Project.id == project_id, Project.admin_id == user.id).first()
    if not p:
        raise HTTPException(404, "Project not found")
        
    if data.name is not None: p.name = data.name
    if data.description is not None: p.description = data.description
    if data.allowed_domains is not None: p.allowed_domains = data.allowed_domains
    
    db.commit()
    db.refresh(p)
    return p

@router.get("/{project_id}/api-keys", response_model=List[APIKeyResponse])
async def list_project_api_keys(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """List all API keys for a project."""
    project = db.query(Project).filter(Project.id == project_id, Project.admin_id == user.id).first()
    if not project:
        raise HTTPException(404, "Project not found or access denied")
    
    keys = db.query(APIKey).filter(APIKey.project_id == project_id).all()
    return keys

@router.post("/{project_id}/api-keys", response_model=APIKeyCreated)
async def create_project_api_key(project_id: int, data: APIKeyCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Generate a new API key for a project."""
    project = db.query(Project).filter(Project.id == project_id, Project.admin_id == user.id).first()
    if not project:
        raise HTTPException(404, "Project not found or access denied")
    
    raw_key = f"rag_live_{secrets.token_hex(24)}"
    hashed_key = hash_api_key(raw_key)
    
    new_key = APIKey(
        key_hash=hashed_key,
        prefix=raw_key[:12],
        name=data.name,
        project_id=project_id,
        user_id=user.id
    )
    db.add(new_key)
    db.commit()
    db.refresh(new_key)
    # Use a dictionary or construct APIKeyCreated manually
    # to avoid from_orm failing because 'key' is not in the DB model
    return {
        "id": new_key.id,
        "name": new_key.name,
        "prefix": new_key.prefix,
        "is_active": new_key.is_active,
        "created_at": new_key.created_at,
        "last_used_at": new_key.last_used_at,
        "key": raw_key
    }

@router.delete("/{project_id}/api-keys/{key_id}")
async def delete_project_api_key(project_id: int, key_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Revoke an API key."""
    key = db.query(APIKey).filter(
        APIKey.id == key_id, 
        APIKey.project_id == project_id
    ).first()
    
    if not key:
        raise HTTPException(404, "API key not found")
    
    project = db.query(Project).filter(Project.id == project_id, Project.admin_id == user.id).first()
    if not project:
        raise HTTPException(403, "Not authorized")
        
    db.delete(key)
    db.commit()
    return {"status": "success", "message": "API key revoked"}

@router.get("/{project_id}/api-logs")
async def list_project_api_logs(
    project_id: int, 
    limit: int = 20, 
    offset: int = 0, 
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    """Fetch API usage logs for a project with pagination."""
    project = db.query(Project).filter(Project.id == project_id, Project.admin_id == user.id).first()
    if not project:
        raise HTTPException(404, "Project not found or access denied")
    
    logs = db.query(APIUsageLog).filter(
        APIUsageLog.project_id == project_id
    ).order_by(APIUsageLog.created_at.desc()).offset(offset).limit(limit).all()
    
    total = db.query(func.count(APIUsageLog.id)).filter(APIUsageLog.project_id == project_id).scalar()
    
    # Manually serialize to avoid lazy loading issues or schema mismatches
    formatted_logs = []
    for log in logs:
        formatted_logs.append({
            "id": log.id,
            "api_key_name": log.api_key.name if log.api_key else "Unknown Key",
            "endpoint": log.endpoint,
            "method": log.method,
            "status_code": log.status_code,
            "latency_ms": log.latency_ms,
            "created_at": log.created_at,
            "request_payload": log.request_payload,
            "response_payload": log.response_payload,
            "user_ip": log.user_ip
        })

    return {
        "logs": formatted_logs,
        "total": total
    }

