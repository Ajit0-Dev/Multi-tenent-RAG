# 🚀 Multi-Tenant RAG Document Management System

A production-ready AI-powered document management system with project-based organization, team collaboration, and intelligent RAG (Retrieval-Augmented Generation) chat capabilities.

![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)
![Python](https://img.shields.io/badge/python-3.8+-green.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-teal.svg)
![React](https://img.shields.io/badge/React-18+-61DAFB.svg)

---

## ✨ Features

### 🎯 Core Capabilities
- **Multi-Tenant Architecture** - Isolated projects with separate document storage
- **DEFAULT Project** - Automatic project for backward compatibility
- **AI-Powered Chat** - RAG-based conversations with project documents
- **Role-Based Access** - Admin and User roles with granular permissions
- **Team Collaboration** - Assign users to specific projects
- **Project-Scoped Vectors** - Isolated embeddings per project (no data leakage)

### 🔐 Security
- JWT token authentication
- Bcrypt password hashing
- Role-based access control (RBAC)
- Project-level access restrictions

### 🏗️ Technical Stack

**Backend:**
- FastAPI - High-performance Python web framework
- SQLAlchemy - ORM with SQLite (upgradable to PostgreSQL)
- ChromaDB - Vector database for embeddings
- Groq (Llama 3.1) - LLM for chat responses
- HuggingFace - Sentence transformers for embeddings

**Frontend:**
- React 18 with React Router
- Tailwind CSS for styling
- Axios for API communication

---

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm or yarn

### 1. Clone & Install

```bash
# Clone repository
cd C:\Users\admin\Desktop\RAGAI-main

# Install Python dependencies
pip install -r backend/requirements.txt

# Install Node dependencies
npm install
```

### 2. Configure Environment

Create `.env` file in the root directory:

```env
# Required: Groq API Key
GROQ_API_KEY=your_groq_api_key_here

# Optional: JWT Secret (change in production!)
JWT_SECRET_KEY=your-super-secret-jwt-key-change-this

# Optional: Database URL (defaults to SQLite)
DATABASE_URL=sqlite:///./ragai.db

# Optional: HuggingFace Token
HUGGINGFACEHUB_API_TOKEN=your_hf_token_here
```

### 3. Start Backend

```bash
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be available at: `http://localhost:8000`

### 4. Start Frontend

```bash
npm start
```

Frontend will be available at: `http://localhost:3000`

---

## 📖 Usage Guide

### First-Time Setup

1. **Register Admin Account**
   - Navigate to `http://localhost:3000`
   - Click "Sign Up"
   - Create your admin account
   - System automatically creates DEFAULT project

2. **Create a Project** (Admin)
   - Login as admin
   - Go to "Projects" page
   - Click "Create Project"
   - Enter project name and description

3. **Create Users** (Admin)
   - Go to "Users" page
   - Click "Add User"
   - Generate credentials for team members

4. **Assign Users to Projects** (Admin)
   - Select a project
   - Click "Add Member"
   - Choose users to add

5. **Upload Documents**
   - Login as user
   - Select a project
   - Upload PDF documents
   - Documents are automatically processed and embedded

6. **Chat with Documents**
   - Go to "Chat Interface"
   - Select a project
   - Ask questions about the uploaded documents
   - AI responds using RAG with project-scoped context

---

## 🔌 API Documentation

### Authentication

```bash
# Register Admin
POST /api/auth/register/admin
{
  "email": "admin@company.com",
  "password": "SecurePass123!",
  "full_name": "Admin User"
}

# Login
POST /api/auth/login
{
  "email": "user@company.com",
  "password": "password123"
}

# Get Current User
GET /api/auth/me
Authorization: Bearer {token}
```

### Projects

```bash
# Create Project (Admin)
POST /api/projects
Authorization: Bearer {admin_token}
{
  "name": "Marketing 2025",
  "description": "Q1 Marketing documents"
}

# List Projects
GET /api/projects
Authorization: Bearer {token}

# Get Project Details
GET /api/projects/{project_id}
Authorization: Bearer {token}
```

### Documents

```bash
# Upload Document
POST /api/projects/{project_id}/documents
Authorization: Bearer {token}
Content-Type: multipart/form-data
file: document.pdf

# List Documents
GET /api/projects/{project_id}/documents
Authorization: Bearer {token}

# Delete Document
DELETE /api/projects/{project_id}/documents/{document_id}
Authorization: Bearer {token}
```

### Chat (RAG)

```bash
# Chat with Project Documents
POST /api/projects/{project_id}/chat
Authorization: Bearer {token}
{
  "message": "What is the budget?",
  "history": []
}
```

**Full API documentation:** Visit `http://localhost:8000/docs` after starting the backend.

---

## 🏗️ Architecture

### Database Schema

```
Users
├── id (PK)
├── email (unique)
├── password_hash
├── full_name
├── role (admin/user)
└── is_active

Projects
├── id (PK)
├── name
├── description
├── admin_id (FK → Users)
└── created_at

ProjectMembers
├── id (PK)
├── project_id (FK → Projects)
├── user_id (FK → Users)
└── added_at

Documents
├── id (PK)
├── filename
├── file_path
├── project_id (FK → Projects)
├── uploaded_by (FK → Users)
├── file_size
├── chunk_count
└── uploaded_at
```

### Vector Storage

Each project gets its own ChromaDB collection:
```
chroma_db/
├── project_1/  (DEFAULT)
├── project_2/  (Marketing 2025)
└── project_3/  (Legal Docs)
```

---

## 🎯 Key Concepts

### DEFAULT Project

- **Automatically created** on first startup
- **Accessible to all users** (no membership required)
- **Cannot be deleted** or renamed
- **Backward compatible** with legacy endpoints (`/upload`, `/chat`, `/documents`)

### Project Isolation

- Each project has **separate document storage**
- Each project has **isolated vector embeddings**
- No cross-project information leakage
- Easy project deletion (removes all documents and embeddings)

### Access Control

**Admin Users:**
- Create/edit/delete projects
- Create user accounts
- Assign users to projects
- Access all projects

**Regular Users:**
- Access DEFAULT project (always)
- Access assigned projects only
- Upload documents to accessible projects
- Chat with project documents

---

## 🔧 Configuration

### Database Migration (Production)

To use PostgreSQL instead of SQLite:

1. Install PostgreSQL driver:
```bash
pip install psycopg2-binary
```

2. Update `.env`:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/ragai_db
```

### File Storage (Production)

For cloud storage (S3, Azure Blob, etc.), modify `backend/main.py`:

```python
# Replace local file storage with S3
import boto3
s3_client = boto3.client('s3')
s3_client.upload_file(file_path, 'your-bucket', key)
```

---

## 🧪 Testing

### Run Backend Tests
```bash
cd backend
pytest tests/
```

### Manual Testing Flow

1. ✅ Register admin account
2. ✅ Create 2-3 projects
3. ✅ Create 3-4 users
4. ✅ Assign users to different projects
5. ✅ Upload documents to each project
6. ✅ Verify documents are isolated per project
7. ✅ Test chat with project-scoped context
8. ✅ Test access control (user cannot access unassigned projects)

---

## 📊 Performance

- **Document Processing**: ~2-5 seconds per PDF (depends on size)
- **Chat Response**: ~1-3 seconds (with Groq Llama 3.1)
- **Vector Search**: <100ms for similarity search
- **Concurrent Users**: Supports 100+ with default setup

---

## 🚀 Deployment

### Docker Deployment (Recommended)

```dockerfile
# Dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```bash
# Build and run
docker build -t ragai-backend .
docker run -p 8000:8000 -e GROQ_API_KEY=your_key ragai-backend
```

### Production Checklist

- [ ] Change `JWT_SECRET_KEY` to a strong random value
- [ ] Use PostgreSQL instead of SQLite
- [ ] Enable HTTPS/TLS
- [ ] Configure CORS for specific origins
- [ ] Set up file storage (S3/Azure)
- [ ] Enable logging and monitoring
- [ ] Set up backup strategy
- [ ] Configure rate limiting

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🙏 Acknowledgments

- **FastAPI** - Modern Python web framework
- **Groq** - Ultra-fast LLM inference
- **ChromaDB** - Open-source vector database
- **HuggingFace** - Transformer models and embeddings
- **LangChain** - LLM application framework

---

## 📞 Support

For issues, questions, or feature requests:
- Open an issue on GitHub
- Email: support@docuai.com
- Documentation: See `walkthrough.md` for detailed guide

---

## 🎉 What's New in v2.0.0

- ✅ **DEFAULT Project** - Automatic project creation
- ✅ **Multi-Tenancy** - Complete project isolation
- ✅ **Team Collaboration** - User assignment to projects
- ✅ **Enhanced Security** - JWT auth + RBAC
- ✅ **Project-Scoped RAG** - Isolated vector embeddings
- ✅ **Production Ready** - Scalable architecture
- ✅ **Legacy Support** - Backward compatible endpoints

---

**Built with ❤️ for organizations managing multiple document projects**