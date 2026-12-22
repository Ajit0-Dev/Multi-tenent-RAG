
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime

from database import get_db
from models import User, Agent, AgentQuestion, AgentProject, Conversation, ChatMessage, Project, AgentGroup, AgentGroupMembership
from auth import get_current_user
from schemas import AgentCreate, AgentUpdate, AgentResponse, AgentQuestionResponse, AgentGroupCreate, AgentGroupResponse, AgentGroupAssignment


router = APIRouter(prefix="/api/agents", tags=["Agents"])


def _build_agent_response(agent, db):
    """Helper to build AgentResponse dict from an Agent ORM object."""
    project_ids = [ap.project_id for ap in agent.agent_projects]
    conversation_count = db.query(func.count(Conversation.id)).filter(
        Conversation.agent_id == agent.id
    ).scalar() or 0

    return {
        "id": agent.id,
        "name": agent.name,
        "is_online": getattr(agent, 'is_online', True),
        "max_capacity": getattr(agent, 'max_capacity', 5),
        "current_chats": getattr(agent, 'current_chats', 0),
        "description": agent.description,
        "system_prompt": agent.system_prompt,
        "intent_keywords": agent.intent_keywords, # Included missing field
        "greeting_message": agent.greeting_message,

        "sub_title": agent.sub_title,
        "business_goal": agent.business_goal,
        "proactive_trigger_seconds": agent.proactive_trigger_seconds,
        "escalation_after_messages": agent.escalation_after_messages,
        "color_scheme": agent.color_scheme,
        "image_url": agent.image_url,
        "voice_id": agent.voice_id,
        "tts_rate": agent.tts_rate,
        "tts_pitch": agent.tts_pitch,
        "tts_volume": agent.tts_volume,
        "status": agent.status.value if hasattr(agent.status, 'value') else agent.status,

        "created_by": agent.created_by,
        "created_at": agent.created_at,
        "updated_at": agent.updated_at,
        "project_ids": project_ids,
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type,
                "options_json": q.options_json,
                "is_mandatory": q.is_mandatory,
                "sort_order": q.sort_order,
                "parent_answer": q.parent_answer,
            }
            for q in agent.questions
        ],
        "conversation_count": conversation_count,
    }


@router.get("/")
async def list_agents(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """List all agents created by the current user."""
    agents = db.query(Agent).filter(Agent.created_by == user.id).order_by(Agent.updated_at.desc()).all()
    return [_build_agent_response(a, db) for a in agents]


@router.post("/")
async def create_agent(data: AgentCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Create a new agent with questions and project links."""
    agent = Agent(
        name=data.name,
        is_online=data.is_online,
        max_capacity=data.max_capacity,
        description=data.description,

        system_prompt=data.system_prompt,
        greeting_message=data.greeting_message,
        sub_title=data.sub_title,
        business_goal=data.business_goal,
        proactive_trigger_seconds=data.proactive_trigger_seconds,
        color_scheme=data.color_scheme,
        image_url=data.image_url,
        voice_id=data.voice_id,
        tts_rate=data.tts_rate,
        tts_pitch=data.tts_pitch,
        tts_volume=data.tts_volume,
        status=data.status,
        created_by=user.id,
    )
    db.add(agent)
    db.flush()  # Get agent.id before adding children

    # Add questions
    for q in data.questions:
        db.add(AgentQuestion(
            agent_id=agent.id,
            question_text=q.question_text,
            question_type=q.question_type,
            options_json=q.options_json,
            is_mandatory=q.is_mandatory,
            sort_order=q.sort_order,
        ))

    # Link projects
    for pid in data.project_ids:
        project = db.query(Project).filter(Project.id == pid).first()
        if project:
            db.add(AgentProject(agent_id=agent.id, project_id=pid))

    db.commit()
    db.refresh(agent)
    return _build_agent_response(agent, db)


@router.get("/groups/{group_id}", response_model=AgentGroupResponse)
async def get_agent_group(group_id: int, db: Session = Depends(get_db)):
    """Get group details (Publicly accessible for floating bot)."""
    group = db.query(AgentGroup).filter(AgentGroup.id == group_id).first()
    if not group:
        raise HTTPException(404, "Group not found")
        
    agent_ids = [m.agent_id for m in group.memberships]
    return {
        "id": group.id,
        "name": group.name,
        "description": group.description,
        "greeting_message": group.greeting_message,
        "fallback_message": group.fallback_message,
        "avatar_url": group.avatar_url,
        "working_hours": group.working_hours,
        "created_by": group.created_by,
        "created_at": group.created_at,
        "agent_ids": agent_ids
    }


@router.get("/groups", response_model=List[AgentGroupResponse])
async def list_agent_groups(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """List all groups created by the current user."""
    groups = db.query(AgentGroup).filter(AgentGroup.created_by == user.id).all()
    
    result = []
    for g in groups:
        agent_ids = [m.agent_id for m in g.memberships]
        result.append({
            "id": g.id,
            "name": g.name,
            "description": g.description,
            "greeting_message": g.greeting_message,
            "fallback_message": g.fallback_message,
            "avatar_url": g.avatar_url,
            "working_hours": g.working_hours,
            "created_by": g.created_by,
            "created_at": g.created_at,
            "agent_ids": agent_ids
        })

    return result


@router.post("/groups", response_model=AgentGroupResponse)
async def create_agent_group(data: AgentGroupCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Create a new expertise group."""
    group = AgentGroup(
        name=data.name, 
        description=data.description, 
        greeting_message=data.greeting_message,
        fallback_message=data.fallback_message,
        avatar_url=data.avatar_url,
        working_hours=data.working_hours,
        created_by=user.id
    )




    db.add(group)
    db.commit()
    db.refresh(group)
    
    return {
        "id": group.id,
        "name": group.name,
        "description": group.description,
        "greeting_message": group.greeting_message,
        "fallback_message": group.fallback_message,
        "avatar_url": group.avatar_url,
        "working_hours": group.working_hours,
        "created_by": group.created_by,
        "created_at": group.created_at,
        "agent_ids": []
    }



@router.put("/groups/{group_id}", response_model=AgentGroupResponse)
async def update_agent_group(group_id: int, data: AgentGroupCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Update an expertise group."""
    group = db.query(AgentGroup).filter(AgentGroup.id == group_id, AgentGroup.created_by == user.id).first()
    if not group:
        raise HTTPException(404, "Group not found or not authorized")
        
    group.name = data.name
    group.description = data.description
    group.greeting_message = data.greeting_message
    group.fallback_message = data.fallback_message
    group.avatar_url = data.avatar_url
    group.working_hours = data.working_hours
    db.commit()
    db.refresh(group)
    
    agent_ids = [m.agent_id for m in group.memberships]
    return {
        "id": group.id,
        "name": group.name,
        "description": group.description,
        "greeting_message": group.greeting_message,
        "fallback_message": group.fallback_message,
        "avatar_url": group.avatar_url,
        "working_hours": group.working_hours,
        "created_by": group.created_by,
        "created_at": group.created_at,
        "agent_ids": agent_ids
    }



@router.delete("/groups/{group_id}")
async def delete_agent_group(group_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Delete an expertise group."""
    group = db.query(AgentGroup).filter(AgentGroup.id == group_id, AgentGroup.created_by == user.id).first()
    if not group:
        raise HTTPException(404, "Group not found or not authorized")
        
    db.delete(group)
    db.commit()
    return {"status": "success", "message": "Group deleted"}


@router.get("/{agent_id:int}", response_model=AgentResponse)
async def get_agent(agent_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):

    """Get a single agent by ID."""
    agent = db.query(Agent).filter(Agent.id == agent_id, Agent.created_by == user.id).first()
    if not agent:
        raise HTTPException(404, "Agent not found")
    return _build_agent_response(agent, db)

@router.put("/{agent_id:int}", response_model=AgentResponse)
async def update_agent(agent_id: int, data: AgentUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):

    """Update an existing agent. Replaces questions and project links if provided."""
    agent = db.query(Agent).filter(Agent.id == agent_id, Agent.created_by == user.id).first()
    if not agent:
        raise HTTPException(404, "Agent not found")

    # Update scalar fields
    update_fields = ["name", "is_online", "max_capacity", "description", "system_prompt", "greeting_message",
                     "sub_title", "business_goal", "proactive_trigger_seconds", "escalation_after_messages",
                     "color_scheme", "image_url", "voice_id", "tts_rate", "tts_pitch", "tts_volume", "status"]

    for field in update_fields:
        value = getattr(data, field, None)
        if value is not None:
            setattr(agent, field, value)

    agent.updated_at = datetime.utcnow()

    # Replace questions if provided
    if data.questions is not None:
        # Delete existing questions
        db.query(AgentQuestion).filter(AgentQuestion.agent_id == agent.id).delete()
        for q in data.questions:
            db.add(AgentQuestion(
                agent_id=agent.id,
                question_text=q.question_text,
                question_type=q.question_type,
                options_json=q.options_json,
                is_mandatory=q.is_mandatory,
                sort_order=q.sort_order,
            ))

    # Replace project links if provided
    if data.project_ids is not None:
        db.query(AgentProject).filter(AgentProject.agent_id == agent.id).delete()
        for pid in data.project_ids:
            project = db.query(Project).filter(Project.id == pid).first()
            if project:
                db.add(AgentProject(agent_id=agent.id, project_id=pid))

    db.commit()
    db.refresh(agent)
    return _build_agent_response(agent, db)

@router.delete("/{agent_id:int}")
async def delete_agent(agent_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):

    """Delete an agent and all its questions/project links."""
    agent = db.query(Agent).filter(Agent.id == agent_id, Agent.created_by == user.id).first()
    if not agent:
        raise HTTPException(404, "Agent not found")

    # Nullify agent_id on conversations (don't delete them)
    db.query(Conversation).filter(Conversation.agent_id == agent.id).update({"agent_id": None})

    db.delete(agent)
    db.commit()
    return {"status": "agent deleted"}

@router.post("/{agent_id:int}/copy", response_model=AgentResponse)
async def copy_agent(agent_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Duplicate an agent with all its questions and project links."""
    original = db.query(Agent).filter(Agent.id == agent_id, Agent.created_by == user.id).first()
    if not original:
        raise HTTPException(404, "Agent not found")

    new_agent = Agent(
        name=f"{original.name} (Copy)",
        description=original.description,
        system_prompt=original.system_prompt,
        greeting_message=original.greeting_message,
        sub_title=original.sub_title,
        business_goal=original.business_goal,
        proactive_trigger_seconds=original.proactive_trigger_seconds,
        color_scheme=original.color_scheme,
        image_url=original.image_url,
        voice_id=original.voice_id,
        tts_rate=original.tts_rate,
        tts_pitch=original.tts_pitch,
        tts_volume=original.tts_volume,
        status="draft",
        created_by=user.id,
    )
    db.add(new_agent)
    db.flush()

    # Copy questions
    for q in original.questions:
        db.add(AgentQuestion(
            agent_id=new_agent.id,
            question_text=q.question_text,
            question_type=q.question_type,
            options_json=q.options_json,
            is_mandatory=q.is_mandatory,
            sort_order=q.sort_order,
        ))

    # Copy project links
    for ap in original.agent_projects:
        db.add(AgentProject(agent_id=new_agent.id, project_id=ap.project_id))

    db.commit()
    db.refresh(new_agent)
    return _build_agent_response(new_agent, db)

@router.get("/{agent_id:int}/conversations")
async def get_agent_conversations(agent_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):

    """Get all conversations linked to a specific agent."""
    agent = db.query(Agent).filter(Agent.id == agent_id, Agent.created_by == user.id).first()
    if not agent:
        raise HTTPException(404, "Agent not found")

    results = db.query(
        Conversation,
        func.count(ChatMessage.id).label('message_count')
    ).outerjoin(
        ChatMessage, Conversation.id == ChatMessage.conversation_id
    ).filter(
        Conversation.agent_id == agent_id
    ).group_by(
        Conversation.id
    ).order_by(
        Conversation.updated_at.desc()
    ).all()

    conversations = []
    for conv, msg_count in results:
        conversations.append({
            "id": conv.id,
            "title": conv.title,
            "project_id": conv.project_id,
            "agent_id": conv.agent_id,
            "message_count": msg_count,
            "created_at": conv.created_at.isoformat(),
            "updated_at": conv.updated_at.isoformat(),
        })
    return conversations




@router.post("/groups/assign")
async def assign_agent_to_group(data: AgentGroupAssignment, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Assign an agent to a group."""
    # Verify ownership of agent and group
    agent = db.query(Agent).filter(Agent.id == data.agent_id, Agent.created_by == user.id).first()
    group = db.query(AgentGroup).filter(AgentGroup.id == data.group_id).first()
    
    if not agent or not group:
        raise HTTPException(404, "Agent or Group not found")
        
    # Check if already assigned
    existing = db.query(AgentGroupMembership).filter(
        AgentGroupMembership.agent_id == data.agent_id,
        AgentGroupMembership.group_id == data.group_id
    ).first()
    
    if not existing:
        membership = AgentGroupMembership(agent_id=data.agent_id, group_id=data.group_id)
        db.add(membership)
        db.commit()
        
    return {"status": "success", "message": "Agent assigned to group"}

@router.delete("/groups/assign/{agent_id}/{group_id}")
async def remove_agent_from_group(agent_id: int, group_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Remove an agent from a group."""
    membership = db.query(AgentGroupMembership).filter(
        AgentGroupMembership.agent_id == agent_id,
        AgentGroupMembership.group_id == group_id
    ).first()
    
    if not membership:
        raise HTTPException(404, "Assignment not found")
        
    db.delete(membership)
    db.commit()
    return {"status": "success", "message": "Agent removed from group"}
