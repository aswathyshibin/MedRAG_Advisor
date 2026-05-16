from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.models.database import get_db
from app.models.user import User
from app.api.auth import get_current_user, get_password_hash
from pydantic import BaseModel
from typing import List

router = APIRouter()

def require_hr(current_user: User = Depends(get_current_user)):
    if current_user.role != "HR":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    return current_user

class DoctorCreate(BaseModel):
    username: str
    password: str

class DoctorUpdate(BaseModel):
    password: str

@router.post("/doctors", response_model=dict)
def create_doctor(doc_in: DoctorCreate, db: Session = Depends(get_db), current_user: User = Depends(require_hr)):
    existing_user = db.query(User).filter(User.username == doc_in.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = get_password_hash(doc_in.password)
    new_user = User(username=doc_in.username, hashed_password=hashed_password, role="Doctor")
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "Doctor created successfully", "username": new_user.username}

@router.get("/doctors", response_model=List[dict])
def list_doctors(db: Session = Depends(get_db), current_user: User = Depends(require_hr)):
    docs = db.query(User).filter(User.role == "Doctor").all()
    return [{"id": doc.id, "username": doc.username} for doc in docs]

@router.put("/doctors/{user_id}", response_model=dict)
def update_doctor(user_id: int, doc_in: DoctorUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_hr)):
    user = db.query(User).filter(User.id == user_id, User.role == "Doctor").first()
    if not user:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    user.hashed_password = get_password_hash(doc_in.password)
    db.commit()
    return {"message": "Doctor updated successfully"}
