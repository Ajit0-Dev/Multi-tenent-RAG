# 🎯 Quick Start Guide

## Prerequisites Check
- ✅ Python 3.8+ installed
- ✅ Node.js 16+ installed
- ✅ Groq API key obtained

## Step 1: Install Dependencies

```bash
# Install Python packages
pip install -r backend/requirements.txt

# Install Node packages
npm install
```

## Step 2: Configure Environment

Create `.env` file in the root directory:

```env
GROQ_API_KEY=your_groq_api_key_here
JWT_SECRET_KEY=your-super-secret-key-change-this
```

## Step 3: Start Backend

```bash
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

**Expected output:**
```
✅ Database tables created successfully
✅ Created DEFAULT project (ID: 1)
🚀 Multi-Tenant RAG API is running!
📁 DEFAULT project is ready for document uploads
```

## Step 4: Test Backend (Optional)

```bash
python test_backend.py
```

## Step 5: Start Frontend

```bash
npm start
```

Frontend will open at `http://localhost:3000`

## Step 6: First Login

1. Click "Sign Up"
2. Create admin account:
   - Email: `admin@yourcompany.com`
   - Password: `YourSecurePassword123!`
   - Name: `Your Name`

## Step 7: Create Your First Project

1. Go to "Projects" (or use DEFAULT project)
2. Click "Create Project"
3. Enter project details
4. Upload PDF documents
5. Go to Chat Interface
6. Select your project
7. Ask questions about your documents!

## 🎉 You're Done!

Your multi-tenant RAG system is now running with:
- ✅ DEFAULT project (auto-created)
- ✅ Project-based document management
- ✅ AI-powered chat with RAG
- ✅ User authentication
- ✅ Team collaboration

## Need Help?

- **API Docs**: http://localhost:8000/docs
- **Full Guide**: See `README.md`
- **Walkthrough**: See `walkthrough.md`
