from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import json
from typing import List, Optional

from database import get_db
from models import Lead, User, Agent, Conversation, Project, ProjectMember
from schemas import LeadCreate, LeadResponse, LeadUpdate
from auth import get_current_user, get_current_admin

router = APIRouter(prefix="/api/leads", tags=["leads"])

@router.post("/", response_model=LeadResponse)
def create_lead(
    lead_in: LeadCreate,
    db: Session = Depends(get_db)
):
    """Create a new lead (onboarding submission)."""
    # Verify agent exists if provided
    if lead_in.agent_id:
        agent = db.query(Agent).filter(Agent.id == lead_in.agent_id).first()
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")
            
    # Verify conversation exists if provided
    if lead_in.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == lead_in.conversation_id).first()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")

    # Verify project exists if provided
    if lead_in.target_project_id:
        project = db.query(Project).filter(Project.id == lead_in.target_project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    new_lead = Lead(
        agent_id=lead_in.agent_id,
        conversation_id=lead_in.conversation_id,
        target_project_id=lead_in.target_project_id,
        user_data=json.dumps(lead_in.user_data)
    )
    
    db.add(new_lead)
    db.commit()
    db.refresh(new_lead)
    
    return new_lead

@router.get("/", response_model=List[LeadResponse])
def get_leads(
    agent_id: Optional[int] = None,
    lead_status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all leads (admin only)."""
    # Only admins can view leads
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    query = db.query(Lead)
    if agent_id:
        query = query.filter(Lead.agent_id == agent_id)
    if lead_status:
        query = query.filter(Lead.status == lead_status)
        
    leads = query.order_by(Lead.created_at.desc()).all()
    return leads

@router.patch("/{lead_id}", response_model=LeadResponse)
def update_lead(
    lead_id: int,
    lead_out: LeadUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """Update lead status (Approve/Reject) and add notes."""
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(404, "Lead not found")

    if lead_out.status:
        lead.status = lead_out.status
    if lead_out.admin_note:
        lead.admin_note = lead_out.admin_note

    # Logic for approval: Add to project
    if lead_out.status == "APPROVED" and lead.target_project_id:
        # Get user email from user_data
        try:
            user_data = json.loads(lead.user_data)
            email = user_data.get("email")
            if email:
                # Find user
                user = db.query(User).filter(User.email == email).first()
                if user:
                    # Check if already member
                    existing_member = db.query(ProjectMember).filter(
                        ProjectMember.project_id == lead.target_project_id,
                        ProjectMember.user_id == user.id
                    ).first()
                    if not existing_member:
                        db.add(ProjectMember(
                            project_id=lead.target_project_id,
                            user_id=user.id
                        ))
        except Exception as e:
            print(f"Failed to auto-grant access: {e}")

    db.commit()
    db.refresh(lead)
    return lead
