
from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session
from typing import Optional
import pyotp
import qrcode
import io
import base64

from database import get_db
from models import User, UserRole
from auth import (
    hash_password, verify_password, create_access_token, 
    authenticate_user, get_current_user
)
from schemas import UserRegister, UserLogin, Token, UserResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=Token)
async def register_user(user_data: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    # Generate OTP secret for everyone? Or just create user first.
    # Let's create user normally. OTP setup is optional in settings.
    
    new_user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        full_name=user_data.full_name,
        role=UserRole.USER,
        auth_provider="local"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"access_token": create_access_token(data={"sub": new_user.id}), "token_type": "bearer"}

@router.post("/register/admin", response_model=Token)
async def register_admin(user_data: UserRegister, db: Session = Depends(get_db)):
    """Registration endpoint that creates an admin user."""
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    new_user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        full_name=user_data.full_name,
        role=UserRole.ADMIN,
        auth_provider="local"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"access_token": create_access_token(data={"sub": new_user.id}), "token_type": "bearer"}

@router.post("/login", response_model=Token)
async def login(credentials: UserLogin, db: Session = Depends(get_db)):
    user = authenticate_user(db, credentials.email, credentials.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # If OTP is enabled (secret exists), we might want to check it here or separate step.
    # Simple flow: Login -> Access Token.
    # If using strict 2FA, we would return a temp token and require OTP.
    
    return {"access_token": create_access_token(data={"sub": user.id}), "token_type": "bearer"}

@router.get("/otp/generate")
async def generate_otp(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.otp_secret:
        user.otp_secret = pyotp.random_base32()
        db.commit()
    
    totp = pyotp.TOTP(user.otp_secret)
    uri = totp.provisioning_uri(name=user.email, issuer_name="RAGAI")
    
    # Generate QR Code
    img = qrcode.make(uri)
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    
    return {"otp_uri": uri, "qr_code": img_str}

@router.post("/otp/verify")
async def verify_otp(otp_token: str = Body(..., embed=True), user: User = Depends(get_current_user)):
    if not user.otp_secret:
        raise HTTPException(400, "OTP not initialized")
    
    totp = pyotp.TOTP(user.otp_secret)
    if not totp.verify(otp_token):
        raise HTTPException(401, "Invalid OTP token")
    
    return {"status": "valid"}

@router.get("/me", response_model=UserResponse)
async def me(user: User = Depends(get_current_user)):
    return user

# OAuth skeletons
@router.get("/google/login")
async def google_login():
    return {"message": "Google Login Redirect"} # Needs Client ID/Secret

@router.get("/github/login")
async def github_login():
    return {"message": "GitHub Login Redirect"} # Needs Client ID/Secret
