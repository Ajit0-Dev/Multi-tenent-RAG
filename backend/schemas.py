"""
Pydantic schemas for request/response validation.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class UserRole(str, Enum):
    """User role enumeration"""
    ADMIN = "admin"
    USER = "user"


class LeadStatus(str, Enum):
    """Lead/Request status enumeration"""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"


# ============= Authentication Schemas =============

class UserRegister(BaseModel):
    """Schema for user registration"""
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=1)


class UserLogin(BaseModel):
    """Schema for user login"""
    email: EmailStr
    password: str


class Token(BaseModel):
    """Schema for JWT token response"""
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """Schema for user information in responses"""
    id: int
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============= Project Schemas =============

class ProjectCreate(BaseModel):
    """Schema for creating a new project"""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None


class ProjectUpdate(BaseModel):
    """Schema for updating a project"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    allowed_domains: Optional[str] = None



class ProjectResponse(BaseModel):
    """Schema for project information in responses"""
    id: int
    name: str
    description: Optional[str]
    admin_id: int
    created_at: datetime
    updated_at: datetime
    document_count: Optional[int] = 0
    member_count: Optional[int] = 0
    allowed_domains: Optional[str] = None
    
    class Config:

        from_attributes = True


# ============= Team Member Schemas =============

class TeamMemberAdd(BaseModel):
    """Schema for adding a team member to a project"""
    user_id: int


class TeamMemberResponse(BaseModel):
    """Schema for team member information"""
    id: int
    project_id: int
    user_id: int
    added_at: datetime
    user: UserResponse
    
    class Config:
        from_attributes = True


# ============= Document Schemas =============

class DocumentResponse(BaseModel):
    """Schema for document information in responses"""
    id: int
    filename: str
    file_path: str
    project_id: int
    uploaded_by: Optional[int]
    file_size: int
    chunk_count: int
    extracted_text: Optional[str] = None
    status: Optional[str] = "processing"
    uploaded_at: datetime
    is_temporary: bool
    
    class Config:
        from_attributes = True


# ============= Chat Schemas =============

class ChatMessage(BaseModel):
    """Schema for a single chat message"""
    role: str
    content: str


class ChatRequest(BaseModel):
    """Schema for chat request"""
    message: str
    history: Optional[List[ChatMessage]] = []
    conversation_id: Optional[int] = None
    session_id: Optional[str] = None
    group_id: Optional[int] = None # Added for group-based routing
    fingerprint: Optional[str] = None # Added for visitor tracking
    force_new_conversation: Optional[bool] = False






class ChatResponse(BaseModel):
    """Schema for chat response"""
    response: str
    context_used: Optional[List[dict]] = []
    conversation_id: Optional[int] = None
    visitor_id: Optional[int] = None # Added for tracking
    agent_id: Optional[int] = None 
    agent_info: Optional['AgentResponse'] = None # Added for full frontend sync
    action: Optional[str] = None
    intent: Optional[str] = None


# ============= Conversation History Schemas =============

class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    citations: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: int
    title: str
    project_id: Optional[int] = None
    user_id: Optional[int] = None
    group_id: Optional[int] = None
    session_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    messages: List[MessageResponse] = []



    class Config:
        from_attributes = True


class ConversationList(BaseModel):
    id: int
    title: str
    project_id: Optional[int] = None
    created_at: datetime
    message_count: int

    class Config:
        from_attributes = True


# ============= Admin User Creation Schema =============

class AdminCreateUser(BaseModel):
    """Schema for admin creating a new user"""
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=1)
    role: UserRole = UserRole.USER


# ============= AI Configuration Schemas =============

class AIConfigBase(BaseModel):
    """Base schema for AI configuration"""
    provider_name: str = "Groq"
    llm_model: str = "llama-3.1-8b-instant"
    api_key: Optional[str] = None
    embedding_provider: str = "local"
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embedding_api_key: Optional[str] = None
    system_prompt: Optional[str] = None
    temperature: int = 7
    max_tokens: int = 1024
    is_active: bool = True


class AIConfigCreate(AIConfigBase):
    """Schema for creating/updating AI configuration"""
    pass


class AIConfigResponse(AIConfigBase):
    """Schema for AI configuration response"""
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============= Agent Schemas =============

class AgentQuestionCreate(BaseModel):
    """Schema for creating an agent question"""
    question_text: str
    question_type: str = "open"  # "open" or "options"
    options_json: Optional[str] = None
    is_mandatory: bool = False
    sort_order: int = 0
    parent_answer: Optional[str] = None


class AgentQuestionResponse(BaseModel):
    """Schema for agent question response"""
    id: int
    question_text: str
    question_type: str
    options_json: Optional[str] = None
    is_mandatory: bool
    sort_order: int
    parent_answer: Optional[str] = None

    class Config:
        from_attributes = True


class AgentCreate(BaseModel):
    """Schema for creating a new agent"""
    name: str = Field(..., min_length=1, max_length=255)
    is_online: bool = True
    max_capacity: int = 5
    description: Optional[str] = None

    system_prompt: Optional[str] = None
    intent_keywords: Optional[str] = None
    greeting_message: Optional[str] = None
    sub_title: Optional[str] = None
    business_goal: Optional[str] = None
    proactive_trigger_seconds: int = 30
    escalation_after_messages: int = 4
    color_scheme: str = "#3B82F6"
    image_url: Optional[str] = None
    voice_id: Optional[str] = None
    tts_rate: float = 1.0
    tts_pitch: float = 1.0
    tts_volume: float = 1.0
    status: str = "draft"
    project_ids: List[int] = []
    questions: List[AgentQuestionCreate] = []


class AgentUpdate(BaseModel):
    """Schema for updating an agent"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    is_online: Optional[bool] = None
    max_capacity: Optional[int] = None
    description: Optional[str] = None

    system_prompt: Optional[str] = None
    intent_keywords: Optional[str] = None
    greeting_message: Optional[str] = None
    sub_title: Optional[str] = None
    business_goal: Optional[str] = None
    proactive_trigger_seconds: Optional[int] = None
    escalation_after_messages: Optional[int] = None
    color_scheme: Optional[str] = None
    image_url: Optional[str] = None
    voice_id: Optional[str] = None
    tts_rate: Optional[float] = None
    tts_pitch: Optional[float] = None
    tts_volume: Optional[float] = None
    status: Optional[str] = None
    project_ids: Optional[List[int]] = None
    questions: Optional[List[AgentQuestionCreate]] = None


class AgentResponse(BaseModel):
    """Schema for agent response"""
    id: int
    name: str
    is_online: bool = True
    max_capacity: int = 5
    current_chats: int = 0
    description: Optional[str] = None
    system_prompt: Optional[str] = None
    intent_keywords: Optional[str] = None
    greeting_message: Optional[str] = None
    sub_title: Optional[str] = None
    business_goal: Optional[str] = None

    proactive_trigger_seconds: int = 30
    escalation_after_messages: int = 4
    color_scheme: str = "#3b82f6"
    image_url: Optional[str] = None
    voice_id: Optional[str] = None
    tts_rate: float = 1.0
    tts_pitch: float = 1.0
    tts_volume: float = 1.0

    status: str
    created_by: int
    created_at: datetime
    updated_at: datetime
    project_ids: List[int] = []
    questions: List[AgentQuestionResponse] = []
    conversation_count: Optional[int] = 0

    class Config:
        from_attributes = True


# ============= Agent Group Schemas =============

class AgentGroupBase(BaseModel):
    """Base schema for agent groups"""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    greeting_message: Optional[str] = None
    fallback_message: Optional[str] = None
    avatar_url: Optional[str] = None
    working_hours: Optional[str] = None


class AgentGroupCreate(AgentGroupBase):
    """Schema for creating a new agent group"""
    pass

class AgentGroupResponse(AgentGroupBase):
    """Schema for agent group response"""
    id: int
    created_by: Optional[int] = None
    created_at: datetime
    agent_ids: List[int] = []


    class Config:
        from_attributes = True


class AgentGroupAssignment(BaseModel):
    """Schema for assigning an agent to a group"""
    agent_id: int
    group_id: int

class AgentGroupMembershipResponse(BaseModel):
    id: int
    agent_id: int
    group_id: int
    
    class Config:
        from_attributes = True



# ============= Lead Schemas =============

class LeadCreate(BaseModel):
    """Schema for creating a new lead from onboarding"""
    agent_id: Optional[int] = None
    conversation_id: Optional[int] = None
    target_project_id: Optional[int] = None
    user_data: dict  # JSON data from onboarding questions

class LeadUpdate(BaseModel):
    """Schema for updating a lead status or note"""
    status: Optional[LeadStatus] = None
    admin_note: Optional[str] = None

class LeadResponse(BaseModel):
    """Schema for lead response"""
    id: int
    agent_id: Optional[int]
    conversation_id: Optional[int]
    target_project_id: Optional[int]
    status: LeadStatus
    user_data: str  # JSON string
    admin_note: Optional[str]
    created_at: datetime
    updated_at: datetime
    agent: Optional[AgentResponse] = None

    class Config:
        from_attributes = True


# ============= API Key Schemas =============

class APIKeyCreate(BaseModel):
    """Schema for creating a new API key"""
    name: str = Field(..., min_length=1, max_length=255)

class APIKeyResponse(BaseModel):
    """Schema for API key information in lists"""
    id: int
    name: str
    prefix: str
    is_active: bool
    created_at: datetime
    last_used_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class APIKeyCreated(APIKeyResponse):
    """Schema for a newly created API key (shows the full key once)"""
    key: str


# ============= Visitor & Analytics Schemas =============

class VisitorLogResponse(BaseModel):
    id: int
    visitor_id: int
    project_id: Optional[int] = None
    event_type: str
    url: Optional[str] = None
    metadata_json: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class VisitorResponse(BaseModel):
    id: int
    fingerprint: str
    last_ip: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    visit_count: int
    first_seen: datetime
    last_seen: datetime
    
    class Config:
        from_attributes = True

class VisitorDetailResponse(VisitorResponse):
    logs: List[VisitorLogResponse] = []
    conversation_count: int = 0

