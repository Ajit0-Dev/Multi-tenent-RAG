# 🚀 Backend Server Startup Instructions

## ✅ Dependencies Installed

All required Python packages have been installed:
- ✅ FastAPI & Uvicorn
- ✅ SQLAlchemy (database ORM)
- ✅ python-jose (JWT authentication)
- ✅ passlib & bcrypt (password hashing)
- ✅ LangChain & ChromaDB (RAG)
- ✅ Groq (LLM API)
- ✅ HuggingFace (embeddings)

## 🔄 Start the Backend Server

**Option 1: Using the batch file (Recommended)**
```bash
start_backend.bat
```

**Option 2: Manual command**
```bash
# Activate virtual environment
venv\Scripts\activate

# Start server
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

## ✅ Expected Output

When the server starts successfully, you should see:

```
✅ Database tables created successfully
✅ Created DEFAULT project (ID: 1)

🚀 Multi-Tenant RAG API is running!
📁 DEFAULT project is ready for document uploads
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [XXXX] using WatchFiles
INFO:     Started server process [XXXX]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

## 🧪 Test the Backend

Open a **new terminal** and run:

```bash
# Activate venv
venv\Scripts\activate

# Run tests
python test_backend.py
```

Expected test output:
```
🔍 Testing health check...
✅ Backend is running: Multi-Tenant RAG Backend is running
   Version: 2.0.0
   Features: Default Project, Multi-tenant, RAG Chat, JWT Auth

🔍 Testing admin registration...
✅ Admin registered successfully

🔍 Testing get current user...
✅ User info retrieved
   Email: test_admin@docuai.com
   Name: Test Administrator
   Role: admin

🔍 Testing list projects...
✅ Found 1 project(s)
   - DEFAULT: 0 documents, 0 members

🔍 Testing create project...
✅ Project created successfully
   ID: 2
   Name: Test Project

✅ All tests completed!
```

## 🌐 Access the API

- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

## 🎯 Next Steps

1. ✅ Backend is running
2. ✅ DEFAULT project created
3. Start the frontend: `npm start`
4. Visit: http://localhost:3000
5. Register your admin account
6. Create projects and upload documents!

## 🐛 Troubleshooting

### Server won't start
- Make sure port 8000 is not in use
- Check that venv is activated
- Verify all dependencies: `pip install -r backend/requirements.txt`

### Import errors
- Restart the server (CTRL+C then start again)
- Clear Python cache: `del /s /q backend\__pycache__`

### Database errors
- Delete `ragai.db` and restart server (will recreate)

## 📝 Environment Variables

Create `.env` file in the root directory:

```env
# Required
GROQ_API_KEY=your_groq_api_key_here

# Optional (has defaults)
JWT_SECRET_KEY=your-super-secret-key-change-in-production
DATABASE_URL=sqlite:///./ragai.db
```

---

**Your multi-tenant RAG system is ready! 🎉**
