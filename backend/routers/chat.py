
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
import json
import os
from groq import Groq

from database import get_db, DATABASE_URL
from models import User, Conversation, ChatMessage, Project, AIConfig, Agent, AgentProject, Visitor, VisitorLog

from auth import get_current_user
from schemas import ChatRequest, ChatResponse
from vectordb import VectorDB
from .projects import ensure_default_project, ensure_company_project
from typing import Optional

router = APIRouter(tags=["Chat"])

def get_ai_client(db: Session):
    """Get AI client based on active configuration."""
    config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
    
    provider = "Groq"
    api_key = os.getenv("GROQ_API_KEY")
    model = "llama-3.1-8b-instant"
    temperature = 0.7
    
    if config:
        provider = config.provider_name
        if config.api_key:
            api_key = config.api_key
        model = config.llm_model
        temperature = config.temperature / 10.0
    
    if provider.lower() == "openai":
        from openai import OpenAI
        return OpenAI(api_key=api_key), model, temperature, "openai"
    elif provider.lower() == "anthropic":
        import anthropic
        return anthropic.Anthropic(api_key=api_key), model, temperature, "anthropic"
    else: # Default to Groq
        return Groq(api_key=api_key), model, temperature, "groq"

async def resolve_agent_by_ai_intent(message: str, current_agent_id: Optional[int], db: Session, user_id: int, group_id: Optional[int] = None) -> Optional[Agent]:
    """Use AI to classify the user's intent and route to the best agent from a specific pool."""
    query = db.query(Agent).filter(
        Agent.status == "active",
        Agent.created_by == user_id,
        Agent.is_online == True,
        Agent.current_chats < Agent.max_capacity
    )
    
    # If group_id is provided, restrict search to that group
    if group_id:
        query = query.join(AgentGroupMembership).filter(AgentGroupMembership.group_id == group_id)
        
    active_agents = query.all()
    print(f"AI ROUTER: Pool for Group {group_id}: {len(active_agents)} available.")

    
    if not active_agents:
        print("AI ROUTER: No active agents found for this user context!")
        return None

        
    # Build list for AI
    agent_options = []
    for a in active_agents:
        agent_options.append(f"ID: {a.id} | Name: {a.name} | Role: {a.description}")
        
    options_text = "\n".join(agent_options)
    
    # Get AI client
    client, model, temp, provider_name = get_ai_client(db)
    
    prompt = f"""[SYSTEM] You are a highly efficient Router. Categorize the Message into one of the Agent IDs.
[LIST OF AGENTS]
{options_text}

[USER MESSAGE]
"{message}"

[TASK]
Identify the most suitable Agent ID for the message. 
- If uncertain or general, return current: {current_agent_id}.
- If topic shifted, return the new Agent ID.

[RESPONSE FORMAT]
JSON: {{"agent_id": <ID>}}
"""

    try:
        # Use a fast model for routing (always use Groq/Llama-8b if available for speed)
        if provider_name == "groq":
            completion = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.0,
                max_tokens=20,
                response_format={"type": "json_object"} if "llama-3.1" in model else None
            )
            response_text = completion.choices[0].message.content.strip()
            print(f"AI ROUTER: Raw Response: {response_text}")

        elif provider_name == "openai":

            completion = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                temperature=0,
                max_tokens=10
            )
            response_text = completion.choices[0].message.content.strip()
        else:
            return None
            
        import re
        match = re.search(r'\d+', response_text)
        if match:
            suggested_id = int(match.group())
            return db.query(Agent).filter(Agent.id == suggested_id).first()
            
    except Exception as e:
        print(f"AI Router Error: {e}")
        
    return None

async def ensure_visitor(db: Session, fingerprint: Optional[str], ip_address: Optional[str]):
    """Find or create a visitor based on fingerprint and IP."""
    if not fingerprint:
        return None
        
    visitor = db.query(Visitor).filter(Visitor.fingerprint == fingerprint).first()
    if visitor:
        visitor.last_ip = ip_address
        visitor.visit_count += 1
        visitor.last_seen = datetime.utcnow()
    else:
        # Initial visitor creation
        visitor = Visitor(
            fingerprint=fingerprint,
            last_ip=ip_address,
            visit_count=1,
            first_seen=datetime.utcnow(),
            last_seen=datetime.utcnow()
        )
        db.add(visitor)
    
    try:
        db.commit()
        db.refresh(visitor)
    except Exception as e:
        db.rollback()
        print(f"Visitor Tracking Error: {e}")
        return None
        
    return visitor

def log_visitor_activity(db: Session, visitor_id: int, project_id: Optional[int], event_type: str, metadata: dict = None):
    """Log a granular visitor activity hit."""
    # Prevent foreign key constraint violation if project_id is 0 
    if project_id == 0:
        project_id = None
        
    try:
        log = VisitorLog(
            visitor_id=visitor_id,
            project_id=project_id,
            event_type=event_type,
            metadata_json=json.dumps(metadata) if metadata else None,
            created_at=datetime.utcnow()
        )
        db.add(log)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Activity Logging Error: {e}")



@router.post("/api/projects/{project_id}/chat", response_model=ChatResponse)
async def chat(project_id: int, request: ChatRequest, agent_id: Optional[int] = Query(None), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user_ip = "127.0.0.1" # In production, use request.client.host
    visitor = None
    
    # 0. Visitor Identification
    if request.fingerprint:
        visitor = await ensure_visitor(db, request.fingerprint, user_ip)
        if visitor:
            log_visitor_activity(db, visitor.id, project_id, "CHAT_MESSAGE_SENT", {"message_preview": request.message[:50]})


    context = ""
    citations = []
    
    # 1. Context Retrieval (Vector DB)
    agent = None
    try:
        # Load agent if agent_id provided
        if agent_id:
            agent = db.query(Agent).filter(Agent.id == agent_id).first()
            if not agent:
                print(f"Agent {agent_id} not found, proceeding without agent")
                agent_id = None
            elif not agent.is_online:
                print(f"Agent {agent_id} is offline, re-routing required")
                agent = None
                agent_id = None

        
        # --- DYNAMIC AGENT ROUTING (AI-BASED) ---
        suggested_agent = await resolve_agent_by_ai_intent(request.message, agent_id, db, user.id, request.group_id)

        # Handle Busy Group Fallback
        if request.group_id and not suggested_agent and not agent:
            # Check if group is busy or offline
            group_agents = db.query(Agent).join(AgentGroupMembership).filter(AgentGroupMembership.group_id == request.group_id).all()
            if group_agents:
                online_agents = [a for a in group_agents if a.is_online]
                if not online_agents:
                    group_data = db.query(AgentGroup).filter(AgentGroup.id == request.group_id).first()
                    return ChatResponse(
                        response=group_data.fallback_message or "Our team is currently offline. Please leave a message.",
                        action="OFFLINE_MODE",
                        conversation_id=0
                    )
                
                all_busy = all(a.current_chats >= a.max_capacity for a in online_agents)
                if all_busy:
                    group_data = db.query(AgentGroup).filter(AgentGroup.id == request.group_id).first()
                    return ChatResponse(
                        response=group_data.fallback_message or "Our experts are currently busy. Please wait a moment.",
                        action="WAITING_IN_QUEUE",
                        conversation_id=0
                    )

        if suggested_agent and (not agent or suggested_agent.id != agent.id):
            # Atomic capacity updates
            if agent:
                agent.current_chats = max(0, agent.current_chats - 1)
            
            print(f"AI ROUTER: Switching agent: {agent.name if agent else 'None'} -> {suggested_agent.name}")
            agent = suggested_agent
            agent_id = agent.id
            agent.current_chats += 1
            db.commit()



        print(f"Chat request for project {project_id} from user {user.email}, agent_id={agent_id}")

        effective_project_id = project_id
        company_project = ensure_company_project(db)
        print(f"Company project: {company_project.id if company_project else 'None'}")
        company_project_id = company_project.id

        if project_id == 0:
            proj = ensure_default_project(db, user)
            effective_project_id = proj.id
            
        # Get dynamic VectorDB
        config = db.query(AIConfig).filter(AIConfig.is_active == True).first()
        from vectordb import get_embeddings_from_config
        embeddings = get_embeddings_from_config(config)
        dynamic_vdb = VectorDB(DATABASE_URL, embeddings=embeddings)

        # If agent has linked projects, search across all of them
        if agent and agent.agent_projects:
            results = []
            agent_project_ids = [ap.project_id for ap in agent.agent_projects]
            for ap_id in agent_project_ids:
                proj_results = dynamic_vdb.similarity_search(request.message, k=3, filter={"project_id": ap_id})
                results.extend(proj_results)
        else:
            # Similarity Search with project filter (User's Project)
            results = dynamic_vdb.similarity_search(request.message, k=5, filter={"project_id": effective_project_id})
        
        # Dual Search: If it's the floating chatbot (project_id 0), also search company knowledge
        if project_id == 0:
            company_results = dynamic_vdb.similarity_search(request.message, k=5, filter={"project_id": company_project_id})
            results.extend(company_results)
            
        context = "\n".join([d.page_content for d in results])
        citations = [d.metadata for d in results]
        
        # ---- COMPANY COMMUNICATOR SYSTEM PROMPT ----
        if agent:
            company_name = agent.name
            identity = agent.system_prompt or f"You are the virtual assistant for {company_name}."

            # Build the communicator prompt
            communicator_prompt = f"""### CORE IDENTITY (READ CAREFULLY)
You ARE the official virtual assistant for '{company_name}'. 
- You MUST answer on behalf of '{company_name}'.
- NEVER say you are a 'large language model', 'AI', or 'chatbot'.
- NEVER say you 'don't have a team' or 'don't have human employees'.
- If asked who you are, say: "I am the digital assistant for {company_name}, happy to help you!"

## YOUR ROLE
{identity}

## YOUR MISSION
{agent.business_goal or f'Help visitors understand what {company_name} offers and guide them towards speaking with the team for personalized help.'}

## RESPONSE GUIDELINES
- Be professional, warm, and brief.
- Answer using the knowledge base. If not found, say: "I don't have that specific info, but I can connect you with our team who can help."
- Offer human connection if the user asks for pricing, plans, or specific help. Use: "Would you like me to connect you with our team for a more personalized discussion?"

## KNOWLEDGE
{context if context else f'No specific documents. You represent {company_name}. Use the role above to answer.'}
"""
            system_prompt = communicator_prompt

        elif project_id == 0:
            system_prompt = (
                "You are the Real IT Solutions Virtual Assistant. You represent the company and help users with their queries. "
                "You have access to both company-wide knowledge and the user's current documents. "
                f"Use this context to answer accurately: {context}\n\n"
                "If the information is not in the context, be professional and offer to connect them with a human representative."
            )
        else:
            system_prompt = f"Use this context to answer: {context}"
            
    except Exception as e:
        print(f"Vector DB Error: {e}")
        # Fallback without context
        system_prompt = "You are a helpful AI assistant."
    
    # 2. LLM Generation
    try:
        print("Getting AI client...")
        ai_client, model, temperature, provider_type = get_ai_client(db)
        print(f"Using provider: {provider_type}, model: {model}, temperature: {temperature}")
        
        msgs = [{"role": "system", "content": system_prompt}]
        for m in request.history: msgs.append({"role": m.role, "content": m.content})
        msgs.append({"role": "user", "content": request.message})
        
        if provider_type == "anthropic":
            # Anthropic handles messages slightly differently (system prompt is a separate param)
            user_msgs = [m for m in msgs if m["role"] != "system"]
            reply = ai_client.messages.create(
                model=model,
                system=system_prompt,
                messages=user_msgs,
                temperature=temperature,
                max_tokens=1024
            ).content[0].text
        else:
            # Groq and OpenAI share the same client interface
            reply = ai_client.chat.completions.create(
                model=model, 
                messages=msgs,
                temperature=temperature
            ).choices[0].message.content
    except Exception as e:
        print(f"LLM Error: {e}")
        raise HTTPException(status_code=502, detail=f"AI Service Unavailable: {str(e)}")

    # 2.5 Action Parsing — Intent & Consent Detection
    action = None
    intent = None
    user_msg_lower = request.message.lower()

    # Step B: Check for High-Intent Business Queries (Immediate Escalation)
    if agent:
        high_intent_keywords = [
            "price", "pricing", "cost", "how much", "quote", "quotation", 
            "book", "appointment", "schedule", "demo", "buy", "purchase", 
            "consultation", "executive", "connect me", "speak to", "talk to",
            "contact", "call"
        ]
        if any(kw in user_msg_lower for kw in high_intent_keywords):
            # High intent detected - we trigger SHOW_FORM to ensure lead capture
            action = "SHOW_FORM"
            intent = "high_intent_escalation"
            print(f"High-intent SHOW_FORM triggered for agent {agent.id}")

    # Step C: Consent-based escalation (Standard Flow)
    if not action and agent:
        consent_phrases = [
            "yes", "sure", "ok", "please", "connect me", "yes please",
            "let's do it", "sounds good", "absolutely", "definitely",
            "haan", "zaroor", "bilkul", "connect"
        ]
        # Only check consent if the USER message is relatively short (typical of "yes" responses)
        if len(user_msg_lower.split()) <= 4 and any(phrase in user_msg_lower for phrase in consent_phrases):
            # Check if any recent-ish message offered connection
            recent_msgs = (request.history[-4:] or []) + [ChatMessage(role="assistant", content=reply)]
            offered_connection = any(
                any(x in m.content.lower() for x in ["executive", "connect", "representative", "team", "speak with"])
                for m in recent_msgs if m.role == "assistant"
            )
            
            if offered_connection:
                action = "SHOW_FORM"
                intent = "consent_escalation"
                print(f"Consent-led SHOW_FORM triggered for agent {agent.id}")

    # 3. Conversation Storage (Database)
    conv_id = 0
    try:
        db_project_id = project_id if project_id > 0 else None
        
        # Use provided conversation_id or find/create one
        conv = None
        if request.conversation_id and not request.force_new_conversation:
            conv = db.query(Conversation).filter(
                Conversation.id == request.conversation_id,
                Conversation.user_id == user.id
            ).first()
        
        if not conv or request.force_new_conversation:
            # If force new or no conversation ID, we decide whether to resume latest or create new
            if not request.force_new_conversation:
                # Fallback to heuristic: latest active conversation for this project/visitor
                query = db.query(Conversation).filter(Conversation.project_id == db_project_id)
                if user.id:
                    query = query.filter(Conversation.user_id == user.id)
                elif visitor:
                    query = query.filter(Conversation.visitor_id == visitor.id)
                
                conv = query.order_by(Conversation.updated_at.desc()).first()

            
            # If no active conversation found, or too old, or explicitly forced new, create new
            is_old = conv and (datetime.utcnow() - conv.updated_at).total_seconds() > 3600
            if not conv or is_old or request.force_new_conversation:
                # Create new conversation with title from first message
                title = request.message[:50]
                if len(request.message) > 50:
                    title += "..."
                conv = Conversation(
                    title=title, 
                    project_id=db_project_id, 
                    user_id=user.id, 
                    visitor_id=visitor.id if visitor else None,
                    agent_id=agent_id,
                    group_id=request.group_id
                )
                if agent:
                    agent.current_chats += 1

                db.add(conv)
                db.commit()
                db.refresh(conv)


            
        db.add(ChatMessage(conversation_id=conv.id, role="user", content=request.message))
        db.add(ChatMessage(conversation_id=conv.id, role="assistant", content=reply, citations=json.dumps(citations)))
        
        # Ensure session is marked active and updated
        if not conv.session_active and agent:
            # If reactivating an old session, check capacity
            if agent.current_chats < agent.max_capacity:
                agent.current_chats += 1
                conv.session_active = True
        elif not conv.session_active and not agent:
             conv.session_active = True # General bot session
             
        conv.updated_at = datetime.utcnow()
        db.commit()

        conv_id = conv.id
        
    except Exception as e:
        print(f"Database Save Error: {e}")
        # We don't block the response if saving fails, but log it.
        pass
        
    # 3. Handle response delivery

    from .agents import _build_agent_response
    agent_info = _build_agent_response(agent, db) if agent else None
        
    return {
        "response": reply, 
        "context_used": citations, 
        "conversation_id": conv_id, 
        "visitor_id": visitor.id if visitor else None,
        "agent_id": agent_id,
        "agent_info": agent_info,
        "action": action, 
        "intent": intent
    }


