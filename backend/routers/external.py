
from fastapi import APIRouter, Depends, HTTPException, Query, Header, BackgroundTasks, Request
from sqlalchemy.orm import Session
from datetime import datetime
import json
import os
import time
import hashlib
from typing import Optional, Any, List


from database import get_db, DATABASE_URL
from models import Project, ChatMessage, Conversation, AIConfig, APIUsageLog, APIKey, Agent, AgentProject, AgentGroup, AgentGroupMembership
from auth import get_api_key_project
from schemas import ChatRequest, ChatResponse
from vectordb import VectorDB
from .chat import get_ai_client


router = APIRouter(prefix="/api/external", tags=["External API"])


def hash_api_key(api_key: str) -> str:
    return hashlib.sha256(api_key.encode()).hexdigest()


@router.get("/widget-config")
async def get_widget_config(x_api_key: str = Header(..., alias="X-API-KEY"), db: Session = Depends(get_db)):
    """
    Public endpoint for the widget to fetch project branding.
    Returns color, greeting, agent name etc. based on API key.
    No user authentication needed - just a valid API key.
    """
    hashed_key = hash_api_key(x_api_key)
    api_key_record = db.query(APIKey).filter(
        APIKey.key_hash == hashed_key,
        APIKey.is_active == True
    ).first()

    if not api_key_record:
        raise HTTPException(status_code=401, detail="Invalid or inactive API key")

    project = api_key_record.project

    # Find the primary active agent linked to this project
    primary_agent = db.query(Agent).join(AgentProject).filter(
        AgentProject.project_id == project.id,
        Agent.status == "active"
    ).first()

    return {
        "project_name": project.name,
        "agent_name": primary_agent.name if primary_agent else project.name,
        "greeting_message": primary_agent.greeting_message if primary_agent else f"Hi! How can I help you today?",
        "sub_title": primary_agent.sub_title if primary_agent else "Online | Here to help",
        "color_scheme": primary_agent.color_scheme if primary_agent else "#3B82F6",
        "image_url": primary_agent.image_url if primary_agent else None,
        "proactive_trigger_seconds": primary_agent.proactive_trigger_seconds if primary_agent else 30,
    }


def log_api_usage(
    db: Session,
    project_id: int,
    api_key_id: Optional[int],
    endpoint: str,
    method: str,
    request_payload: dict,
    response_payload: dict,
    status_code: int,
    latency_ms: int,
    user_ip: Optional[str] = None
):
    """Save an API usage log to the database in the background."""
    try:
        log_entry = APIUsageLog(
            project_id=project_id,
            api_key_id=api_key_id,
            endpoint=endpoint,
            method=method,
            request_payload=json.dumps(request_payload),
            response_payload=json.dumps(response_payload),
            status_code=status_code,
            latency_ms=latency_ms,
            user_ip=user_ip
        )
        db.add(log_entry)
        db.commit()
    except Exception as e:
        print(f"Failed to save API usage log: {e}")
        db.rollback()


async def get_intent_category(message: str, groups: List[AgentGroup], db: Session) -> str:
    """Use AI to classify the user's intent into one of the available groups."""
    if not groups:
        return "GENERAL"
    
    group_names = [g.name for g in groups]
    group_desc = "\n".join([f"- {g.name}: {g.description or 'No description'}" for g in groups])
    
    prompt = f"""
    Analyze the following user message and classify it into one of these Expertise Groups:
    {group_names}

    Expertise Descriptions:
    {group_desc}
    - GENERAL: For greetings (hi, hello), small talk, or vague queries.

    User Message: "{message}"

    Answer ONLY with the name of the group or "GENERAL".
    """
    
    try:
        # Re-use existing chat client logic
        ai_client, model, temperature, provider_type = get_ai_client(db)
        
        response = ai_client.chat.completions.create(
            model=model,
            messages=[{"role": "system", "content": "You are a routing assistant."},
                      {"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=20
        )

        category = response.choices[0].message.content.strip().upper()
        
        # Clean up response (in case it adds punctuation)
        for name in group_names + ["GENERAL"]:
            if name.upper() in category:
                return name
        return "GENERAL"
    except Exception as e:
        print(f"Intent Dispatcher Error: {e}")
        return "GENERAL"


@router.post("/chat", response_model=ChatResponse)
async def external_chat(
    request: ChatRequest, 
    background_tasks: BackgroundTasks,
    router_request: Request,
    db: Session = Depends(get_db), 
    x_api_key: str = Header(..., alias="X-API-KEY")
):
    """
    Direct RAG chat endpoint for external integrations.
    Authenticated via X-API-KEY header.
    """
    start_time = time.time()
    
    # 0. Domain Verification (Phase 1)
    # Check Origin or Referer header
    origin = router_request.headers.get("origin") or router_request.headers.get("referer")
    
    # Simple clean of origin for comparison (e.g. https://example.com/page -> example.com)
    def clean_url(url):
        if not url: return None
        from urllib.parse import urlparse
        parsed = urlparse(url)
        return parsed.netloc or parsed.path.split('/')[0]

    request_domain = clean_url(origin)

    
    # 0. Manual Auth to get API Key record for logging
    hashed_key = hash_api_key(x_api_key)
    api_key_record = db.query(APIKey).filter(
        APIKey.key_hash == hashed_key,
        APIKey.is_active == True
    ).first()
    
    if not api_key_record:
        raise HTTPException(status_code=401, detail="Invalid or inactive API key")
        
    project = api_key_record.project
    api_key_id = api_key_record.id

    # Verify Domain if Restricted
    if project.allowed_domains:
        allowed = [d.strip() for d in project.allowed_domains.split(',')]
        if request_domain not in allowed:
            print(f"Domain Blocked: {request_domain} not in {allowed}")
            # Optional: for now we allow localhost for testing, but in production this is strict
            if request_domain != "localhost" and request_domain != "127.0.0.1":
                 raise HTTPException(status_code=403, detail=f"Domain '{request_domain}' is not authorized for this API key.")

    
    # Update last used
    api_key_record.last_used_at = datetime.utcnow()
    db.commit()

    print(f"External chat request for project: {project.name} (ID: {project.id})")

    
    context = ""
    citations = []
    
    try:
        # Load AI Config for embeddings and LLM params
        config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
        from vectordb import get_embeddings_from_config
        embeddings = get_embeddings_from_config(config)
        dynamic_vdb = VectorDB(DATABASE_URL, embeddings=embeddings)

        # Similarity Search constrained to the project linked to the API Key
        results = dynamic_vdb.similarity_search(request.message, k=5, filter={"project_id": project.id})
        
        context = "\n".join([d.page_content for d in results])
        citations = [d.metadata for d in results]
        
        system_prompt = f"You are a helpful assistant providing information based on the documents in the project '{project.name}'.\n\nUse this context to answer: {context}"
        
    except Exception as e:
        print(f"Vector DB Error (External): {e}")
        system_prompt = "You are a helpful AI assistant."

    # LLM Generation
    try:
        ai_client, model, temperature, provider_type = get_ai_client(db)
        
        msgs = [{"role": "system", "content": system_prompt}]
        for m in request.history: msgs.append({"role": m.role, "content": m.content})
        msgs.append({"role": "user", "content": request.message})
        
        if provider_type == "anthropic":
            user_msgs = [m for m in msgs if m["role"] != "system"]
            reply = ai_client.messages.create(
                model=model,
                system=system_prompt,
                messages=user_msgs,
                temperature=temperature,
                max_tokens=1024
            ).content[0].text
        else:
            reply = ai_client.chat.completions.create(
                model=model, 
                messages=msgs,
                temperature=temperature
            ).choices[0].message.content
    except Exception as e:
        print(f"LLM Error (External): {e}")
        raise HTTPException(status_code=502, detail=f"AI Service Unavailable: {str(e)}")

    # We don't store "Conversations" in the same way for external hits 
    # unless a conversation_id is provided, but for now we return the pure response.
    # In future, we could associate these with a special 'External' user.
    
    # Calculate Latency
    latency_ms = int((time.time() - start_time) * 1000)
    
    # 3. Handle Persistence (Phase 1)
    conversation_id = request.conversation_id
    
    # If session_id is provided, try to find or create a conversation
    if request.session_id and not conversation_id:
        existing_conv = db.query(Conversation).filter(
            Conversation.session_id == request.session_id,
            Conversation.project_id == project.id
        ).first()
        
        if existing_conv:
            conversation_id = existing_conv.id
        else:
            # 4. Agent Selection (Phase 2 revised - AI Intent Dispatcher)
            agent_id = request.agent_id
            
            if not agent_id:
                # 1. Fetch available groups for this business (Project Admin)
                groups = db.query(AgentGroup).filter(AgentGroup.created_by == project.admin_id).all()

                intent = await get_intent_category(request.message, groups, db)
                
                selected_group = next((g for g in groups if g.name == intent), None)
                
                import random
                if selected_group and selected_group.memberships:
                    # Pick an agent from the matching group
                    agent_id = random.choice([m.agent_id for m in selected_group.memberships])
                else:
                    # Fallback: Pick a general fallback agent (could be project.default_agent_id)
                    fallback_id = project.default_agent_id
                    if not fallback_id:
                        # Fallback to random linked agent if no default
                        linked_agents = db.query(Agent).join(AgentProject).filter(AgentProject.project_id == project.id).all()
                        if linked_agents:
                            fallback_id = random.choice(linked_agents).id
                    agent_id = fallback_id
            
            # Create a new conversation for this session
            new_conv = Conversation(
                title=f"External Session: {request.session_id[:8]}",
                project_id=project.id,
                session_id=request.session_id,
                user_id=None # External visitor
            )
            db.add(new_conv)
            db.commit()
            db.refresh(new_conv)
            conversation_id = new_conv.id

    # Store messages if we have a conversation
    if conversation_id:
        # User message
        user_msg = ChatMessage(
            conversation_id=conversation_id,
            role="user",
            content=request.message
        )
        db.add(user_msg)
        
        # Assistant message
        assistant_msg = ChatMessage(
            conversation_id=conversation_id,
            role="assistant",
            content=reply,
            citations=json.dumps(citations)
        )
        db.add(assistant_msg)
        db.commit()

    
    response_data = {
        "response": reply, 
        "context_used": citations, 
        "conversation_id": conversation_id
    }

    
    # Log usage in background
    background_tasks.add_task(
        log_api_usage,
        db=db,
        project_id=project.id,
        api_key_id=api_key_id,
        endpoint="/api/external/chat",
        method="POST",
        request_payload=request.dict(),
        response_payload=response_data,
        status_code=200,
        latency_ms=latency_ms,
        user_ip=router_request.client.host if router_request.client else None
    )
    
    return response_data

