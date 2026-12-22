"""
Database models for the multi-tenant RAG system.
"""
import os
import sys
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum, Boolean, Float
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import Base


class UserRole(str, enum.Enum):
    """User role enumeration"""
    ADMIN = "admin"
    USER = "user"


class AgentStatus(str, enum.Enum):
    """Agent status enumeration"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    DRAFT = "draft"


class LeadStatus(str, enum.Enum):
    """Lead/Request status enumeration"""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"


class User(Base):
    """User model - represents both admins and regular users."""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=True) # Nullable for OAuth users
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.USER, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Auth fields
    otp_secret = Column(String(32), nullable=True)
    google_id = Column(String(255), unique=True, nullable=True)
    github_id = Column(String(255), unique=True, nullable=True)
    auth_provider = Column(String(50), default="local", nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    created_projects = relationship("Project", back_populates="admin", foreign_keys="Project.admin_id")
    project_memberships = relationship("ProjectMember", back_populates="user", cascade="all, delete-orphan")
    uploaded_documents = relationship("Document", back_populates="uploader", foreign_keys="Document.uploaded_by")
    conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    created_agents = relationship("Agent", back_populates="creator", foreign_keys="Agent.created_by")


class Project(Base):
    """Project model - represents a project with isolated documents."""
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    admin_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    allowed_domains = Column(Text, nullable=True) # Comma-separated list or JSON (e.g. "example.com, shop.org")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    admin = relationship("User", back_populates="created_projects", foreign_keys=[admin_id])
    documents = relationship("Document", back_populates="project", cascade="all, delete-orphan")
    team_members = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan")
    conversations = relationship("Conversation", back_populates="project", cascade="all, delete-orphan")


class Conversation(Base):
    """Conversation model - represents a chat session."""
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True) # Nullable for external visitors
    visitor_id = Column(Integer, ForeignKey("visitors.id", ondelete="SET NULL"), nullable=True) # Linked to Visitor tracking
    session_id = Column(String(255), index=True, nullable=True) # For external visitor tracking
    agent_id = Column(Integer, ForeignKey("agents.id", ondelete="SET NULL"), nullable=True)
    group_id = Column(Integer, ForeignKey("agent_groups.id", ondelete="SET NULL"), nullable=True)
    session_active = Column(Boolean, default=True)




    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    project = relationship("Project", back_populates="conversations")
    user = relationship("User", back_populates="conversations")
    visitor = relationship("Visitor", back_populates="conversations")
    agent = relationship("Agent", back_populates="conversations")
    group = relationship("AgentGroup")


    messages = relationship("ChatMessage", back_populates="conversation", cascade="all, delete-orphan")


class ChatMessage(Base):
    """ChatMessage model - represents a single message in a conversation."""
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    citations = Column(Text, nullable=True)  # Store as JSON string or text
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    conversation = relationship("Conversation", back_populates="messages")


class ProjectMember(Base):
    """ProjectMember model - junction table for projects and users."""
    __tablename__ = "project_members"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    added_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    project = relationship("Project", back_populates="team_members")
    user = relationship("User", back_populates="project_memberships")


class Document(Base):
    """Document model - represents uploaded documents within a project."""
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(512), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    uploaded_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    file_size = Column(Integer, nullable=False)
    chunk_count = Column(Integer, default=0, nullable=False)
    extracted_text = Column(Text, nullable=True)
    status = Column(String(50), default="processing", nullable=True) # values: processing, processed, failed
    is_temporary = Column(Boolean, default=False, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    project = relationship("Project", back_populates="documents")
    uploader = relationship("User", back_populates="uploaded_documents", foreign_keys=[uploaded_by])


class AIConfig(Base):
    """AIConfig model - stores dynamic AI settings and API keys."""
    __tablename__ = "ai_configs"

    id = Column(Integer, primary_key=True, index=True)
    provider_name = Column(String(50), default="Groq", nullable=False) # Groq, OpenAI, etc.
    llm_model = Column(String(100), default="llama-3.1-8b-instant", nullable=False)
    api_key = Column(String(255), nullable=True) # Dynamic API key storage
    
    embedding_provider = Column(String(50), default="local", nullable=False)
    embedding_model = Column(String(100), default="sentence-transformers/all-MiniLM-L6-v2", nullable=False)
    embedding_api_key = Column(String(255), nullable=True)
    
    system_prompt = Column(Text, nullable=True)
    temperature = Column(Integer, default=7, nullable=False) # Stored as 0-10, divide by 10 for LLM
    max_tokens = Column(Integer, default=1024, nullable=False)
    
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class Agent(Base):
    """Agent model - represents a chatbot persona with linked projects."""
    __tablename__ = "agents"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    is_online = Column(Boolean, default=True, nullable=False)
    max_capacity = Column(Integer, default=5, nullable=False)
    current_chats = Column(Integer, default=0, nullable=False)
    description = Column(Text, nullable=True)

    system_prompt = Column(Text, nullable=True)
    intent_keywords = Column(Text, nullable=True)  # Comma-separated keywords (e.g., "access, join, portal")
    greeting_message = Column(Text, nullable=True)
    sub_title = Column(String(255), nullable=True)  # e.g., "Helping you while our team is on call"
    business_goal = Column(Text, nullable=True)     # Instructions for the AI "Communicator" behavior
    proactive_trigger_seconds = Column(Integer, default=30, nullable=False) # Time before bot pops up
    escalation_after_messages = Column(Integer, default=4, nullable=False)  # Offer executive after N user messages
    color_scheme = Column(String(50), default="#3B82F6", nullable=False)
    image_url = Column(String(512), nullable=True)
    voice_id = Column(String(100), nullable=True)
    tts_rate = Column(Float, default=1.0, nullable=False)
    tts_pitch = Column(Float, default=1.0, nullable=False)
    tts_volume = Column(Float, default=1.0, nullable=False)
    status = Column(Enum(AgentStatus), default=AgentStatus.DRAFT, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    creator = relationship("User", back_populates="created_agents", foreign_keys=[created_by])
    questions = relationship("AgentQuestion", back_populates="agent", cascade="all, delete-orphan", order_by="AgentQuestion.sort_order")
    agent_projects = relationship("AgentProject", back_populates="agent", cascade="all, delete-orphan")
    conversations = relationship("Conversation", back_populates="agent")
    group_memberships = relationship("AgentGroupMembership", back_populates="agent", cascade="all, delete-orphan")



class AgentQuestion(Base):
    """AgentQuestion model - pre-defined questions per agent."""
    __tablename__ = "agent_questions"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("agents.id", ondelete="CASCADE"), nullable=False)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(20), default="open", nullable=False)  # 'open' or 'options'
    options_json = Column(Text, nullable=True)  # JSON string for option choices
    is_mandatory = Column(Boolean, default=False, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    parent_answer = Column(Text, nullable=True)  # New: Branching logic (show only if previous answer matches this)

    # Relationships
    agent = relationship("Agent", back_populates="questions")



class AgentProject(Base):
    """AgentProject model - many-to-many junction between Agent and Project."""
    __tablename__ = "agent_projects"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("agents.id", ondelete="CASCADE"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)

    # Relationships
    agent = relationship("Agent", back_populates="agent_projects")
    project = relationship("Project")


class AgentGroup(Base):
    """AgentGroup model - represents a department/expertise area (e.g., 'Sales', 'Support')."""
    __tablename__ = "agent_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    greeting_message = Column(Text, nullable=True)
    fallback_message = Column(Text, nullable=True)
    avatar_url = Column(String(512), nullable=True)
    working_hours = Column(Text, nullable=True) # JSON string
    created_by = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


    # Relationships
    creator = relationship("User")
    memberships = relationship("AgentGroupMembership", back_populates="group", cascade="all, delete-orphan")



class AgentGroupMembership(Base):
    """AgentGroupMembership model - junction table for Agents and Groups."""
    __tablename__ = "agent_group_memberships"

    agent_id = Column(Integer, ForeignKey("agents.id", ondelete="CASCADE"), primary_key=True)
    group_id = Column(Integer, ForeignKey("agent_groups.id", ondelete="CASCADE"), primary_key=True)

    # Relationships
    agent = relationship("Agent", back_populates="group_memberships")
    group = relationship("AgentGroup", back_populates="memberships")




class Lead(Base):
    """Lead model - stores data collected during conversational onboarding."""
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("agents.id", ondelete="SET NULL"), nullable=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True)
    target_project_id = Column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    status = Column(Enum(LeadStatus), default=LeadStatus.PENDING, nullable=False)
    user_data = Column(Text, nullable=False)  # JSON string containing name, email, answers, etc.
    admin_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    agent = relationship("Agent")
    conversation = relationship("Conversation")
    target_project = relationship("Project")


class APIKey(Base):
    """APIKey model - stores project-specific access tokens for external integrations."""
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    key_hash = Column(String(255), unique=True, index=True, nullable=False)
    prefix = Column(String(32), nullable=False)  # First few chars for identification (e.g. rag_live_...)
    name = Column(String(255), nullable=False)   # Label (e.g. "CRM Integration")
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_used_at = Column(DateTime, nullable=True)

    # Relationships
    project = relationship("Project")
    creator = relationship("User")


class APIUsageLog(Base):
    """APIUsageLog model - stores audit trail for external API hits."""
    __tablename__ = "api_usage_logs"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    api_key_id = Column(Integer, ForeignKey("api_keys.id", ondelete="SET NULL"), nullable=True)
    endpoint = Column(String(255), nullable=False)
    method = Column(String(10), nullable=False)
    request_payload = Column(Text, nullable=True) # Full request JSON
    response_payload = Column(Text, nullable=True) # Full response JSON
    status_code = Column(Integer, nullable=False)
    latency_ms = Column(Integer, nullable=False)
    user_ip = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    project = relationship("Project")
    api_key = relationship("APIKey")


class Visitor(Base):
    """Visitor model - represents an anonymous visitor to the floating chatbot."""
    __tablename__ = "visitors"

    id = Column(Integer, primary_key=True, index=True)
    fingerprint = Column(String(255), unique=True, index=True, nullable=False)
    last_ip = Column(String(50), nullable=True)
    city = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    visit_count = Column(Integer, default=1, nullable=False)
    first_seen = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_seen = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relationships
    logs = relationship("VisitorLog", back_populates="visitor", cascade="all, delete-orphan")
    conversations = relationship("Conversation", back_populates="visitor")


class VisitorLog(Base):
    """VisitorLog model - stores granular activity hits (events)."""
    __tablename__ = "visitor_logs"

    id = Column(Integer, primary_key=True, index=True)
    visitor_id = Column(Integer, ForeignKey("visitors.id", ondelete="CASCADE"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    event_type = Column(String(50), nullable=False) # e.g., 'PAGE_LOAD', 'CHAT_OPEN', 'MSG_SENT'
    url = Column(String(512), nullable=True)
    metadata_json = Column(Text, nullable=True) # JSON details
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    visitor = relationship("Visitor", back_populates="logs")
    project = relationship("Project")


