
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta

from database import get_db
from models import User, Visitor, VisitorLog, Conversation, Project
from auth import get_current_user
from schemas import VisitorResponse, VisitorDetailResponse, VisitorLogResponse

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("/visitors", response_model=List[VisitorResponse])
def list_visitors(
    status: Optional[str] = Query(None),
    loyalty: Optional[str] = Query(None),
    country: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """List all visitors who have interacted with the user's projects."""
    # For now, we get all visitors globally or could filter by projects owned by user
    query = db.query(Visitor)
    
    if loyalty == "returning":
        query = query.filter(Visitor.visit_count > 1)
    elif loyalty == "new":
        query = query.filter(Visitor.visit_count == 1)
        
    if country:
        query = query.filter(Visitor.country == country)
        
    # Order by most recent activity
    return query.order_by(desc(Visitor.last_seen)).limit(100).all()

@router.get("/visitors/{visitor_id}", response_model=VisitorDetailResponse)
def get_visitor_details(
    visitor_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Get detailed profile and timeline for a specific visitor."""
    visitor = db.query(Visitor).filter(Visitor.id == visitor_id).first()
    if not visitor:
        raise HTTPException(status_code=404, detail="Visitor not found")
        
    # Get conversation count
    conv_count = db.query(func.count(Conversation.id)).filter(Conversation.visitor_id == visitor_id).scalar()
    
    # Get logs
    logs = db.query(VisitorLog).filter(VisitorLog.visitor_id == visitor_id).order_by(desc(VisitorLog.created_at)).all()
    
    return {
        **visitor.__dict__,
        "logs": logs,
        "conversation_count": conv_count or 0
    }

@router.get("/stats")
def get_analytics_stats(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Get high-level KPI stats for the analytics dashboard."""
    total_visitors = db.query(func.count(Visitor.id)).scalar() or 0
    returning_visitors = db.query(func.count(Visitor.id)).filter(Visitor.visit_count > 1).scalar() or 0
    
    # Repeat rate percentage
    repeat_rate = (returning_visitors / total_visitors * 100) if total_visitors > 0 else 0
    
    # Active in last 24h
    last_24h = datetime.utcnow() - timedelta(hours=24)
    active_24h = db.query(func.count(Visitor.id)).filter(Visitor.last_seen >= last_24h).scalar() or 0
    
    return {
        "total_visitors": total_visitors,
        "repeat_rate": round(repeat_rate, 1),
        "active_24h": active_24h,
        "new_today": db.query(func.count(Visitor.id)).filter(Visitor.first_seen >= last_24h).scalar() or 0
    }

@router.post("/sessions/cleanup")
def cleanup_stale_sessions(db: Session = Depends(get_db)):
    """
    Identify idle conversations, set them to inactive,
    and release the assigned agent's capacity.
    """
    # 1. Threshold: 10 minutes of inactivity
    threshold = datetime.utcnow() - timedelta(minutes=10)
    
    # 2. Find active conversations with an agent that haven't been updated
    stale_conversations = db.query(Conversation).filter(
        Conversation.session_active == True,
        Conversation.agent_id != None,
        Conversation.updated_at < threshold
    ).all()
    
    if not stale_conversations:
        return {"status": "success", "cleaned_up": 0}
    
    # 3. Group by agent to perform capacity updates
    agent_releases = {}
    for conv in stale_conversations:
        conv.session_active = False
        if conv.agent_id not in agent_releases:
            agent_releases[conv.agent_id] = 0
        agent_releases[conv.agent_id] += 1
    
    # 4. Update agent current_chats
    for agent_id, count in agent_releases.items():
        agent = db.query(Agent).filter(Agent.id == agent_id).first()
        if agent:
            # Atomic decrement
            agent.current_chats = max(0, agent.current_chats - count)
            
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Cleanup failed: {str(e)}")

    return {"status": "success", "cleaned_up": len(stale_conversations)}


@router.get("/live/agents")
def get_live_agent_monitoring(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Get real-time status and workload for all agents."""
    from models import Agent, Conversation
    
    agents = db.query(Agent).all()
    
    monitoring_data = []
    for agent in agents:
        # Get active conversations for this agent
        active_convs = db.query(Conversation).filter(
            Conversation.agent_id == agent.id,
            Conversation.session_active == True
        ).order_by(desc(Conversation.updated_at)).all()
        
        monitoring_data.append({
            "id": agent.id,
            "name": agent.name,
            "image_url": agent.image_url,
            "is_online": agent.is_online,
            "max_capacity": agent.max_capacity,
            "current_chats": agent.current_chats,
            "active_sessions": [
                {
                    "id": conv.id,
                    "title": conv.title,
                    "updated_at": conv.updated_at.isoformat(),
                    "message_count": db.query(func.count(ChatMessage.id)).filter(ChatMessage.conversation_id == conv.id).scalar() or 0
                } for conv in active_convs
            ]
        })
        
    return monitoring_data


@router.get("/live/summary")
def get_live_system_summary(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Get high-level live system status."""
    from models import Agent, Conversation
    
    total_agents = db.query(func.count(Agent.id)).scalar() or 0
    online_agents = db.query(func.count(Agent.id)).filter(Agent.is_online == True).scalar() or 0
    active_sessions = db.query(func.count(Conversation.id)).filter(Conversation.session_active == True).scalar() or 0
    
    # Calculate average workload
    avg_workload = 0
    if online_agents > 0:
        total_current = db.query(func.sum(Agent.current_chats)).filter(Agent.is_online == True).scalar() or 0
        avg_workload = round((total_current / (online_agents * 5)) * 100, 1) # Assuming default capacity 5 for avg
        
    return {
        "online_agents": online_agents,
        "total_agents": total_agents,
        "active_sessions": active_sessions,
        "avg_workload_percent": avg_workload
    }

