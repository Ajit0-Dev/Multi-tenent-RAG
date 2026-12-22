
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional

from database import get_db
from models import User, Conversation, ChatMessage, Project, Agent
from auth import get_current_user

router = APIRouter(tags=["Conversations"])

@router.get("/api/conversations")
async def get_conversation_history(
    project_id: Optional[int] = Query(None, description="Filter by project ID"),
    agent_id: Optional[int] = Query(None, description="Filter by agent ID"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Get conversation history for the current user.
    Optionally filter by project_id and/or agent_id.
    """
    try:
        query = db.query(
            Conversation,
            func.count(ChatMessage.id).label('message_count'),
            Project.name.label('project_name'),
            Agent.name.label('agent_name')
        ).outerjoin(
            ChatMessage, Conversation.id == ChatMessage.conversation_id
        ).outerjoin(
            Project, Conversation.project_id == Project.id
        ).outerjoin(
            Agent, Conversation.agent_id == Agent.id
        ).filter(
            Conversation.user_id == user.id
        ).group_by(
            Conversation.id, Project.name, Agent.name
        )
        
        # Apply project filter if provided
        if project_id is not None:
            if project_id == 0:
                # Filter for conversations without a project (General AI)
                query = query.filter(Conversation.project_id.is_(None))
            else:
                query = query.filter(Conversation.project_id == project_id)
        
        # Apply agent filter if provided
        if agent_id is not None:
            query = query.filter(Conversation.agent_id == agent_id)
        
        results = query.order_by(Conversation.updated_at.desc()).all()
        
        conversations = []
        for conv, msg_count, proj_name, ag_name in results:
            conversations.append({
                "id": conv.id,
                "title": conv.title,
                "project_id": conv.project_id,
                "project_name": proj_name or "General AI",
                "agent_id": conv.agent_id,
                "agent_name": ag_name,
                "message_count": msg_count,
                "session_active": conv.session_active,
                "created_at": conv.created_at.isoformat(),
                "updated_at": conv.updated_at.isoformat()
            })
        
        return conversations
        
    except Exception as e:
        print(f"Error fetching history: {e}")
        raise HTTPException(500, str(e))


@router.get("/api/conversations/{conversation_id}")
async def get_conversation_detail(
    conversation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Get full conversation details including all messages.
    """
    try:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user.id
        ).first()
        
        if not conversation:
            raise HTTPException(404, "Conversation not found")
        
        messages = db.query(ChatMessage).filter(
            ChatMessage.conversation_id == conversation_id
        ).order_by(ChatMessage.created_at.asc()).all()
        
        return {
            "id": conversation.id,
            "title": conversation.title,
            "project_id": conversation.project_id,
            "agent_id": conversation.agent_id,
            "session_active": conversation.session_active,
            "created_at": conversation.created_at.isoformat(),
            "updated_at": conversation.updated_at.isoformat(),
            "messages": [
                {
                    "id": msg.id,
                    "role": msg.role,
                    "content": msg.content,
                    "citations": msg.citations,
                    "created_at": msg.created_at.isoformat()
                }
                for msg in messages
            ]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error fetching conversation: {e}")
        raise HTTPException(500, str(e))


@router.delete("/api/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Delete a conversation and all its messages.
    """
    try:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user.id
        ).first()
        
        if not conversation:
            raise HTTPException(404, "Conversation not found")
        
        db.delete(conversation)
        db.commit()
        
        return {"message": "Conversation deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"Error deleting conversation: {e}")
        raise HTTPException(500, str(e))


@router.patch("/api/conversations/{conversation_id}/complete")
async def complete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Mark a conversation as completed and recover agent capacity.
    """
    try:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id
        ).first()
        
        if not conversation:
            raise HTTPException(404, "Conversation not found")
            
        if conversation.session_active:
            conversation.session_active = False
            if conversation.agent_id:
                agent = db.query(Agent).filter(Agent.id == conversation.agent_id).first()
                if agent:
                    agent.current_chats = max(0, agent.current_chats - 1)
            db.commit()
            
        return {"status": "success", "message": "Conversation completed and capacity recovered"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"Error completing conversation: {e}")
        raise HTTPException(500, str(e))
