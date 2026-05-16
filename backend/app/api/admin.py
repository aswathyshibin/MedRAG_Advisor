import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from app.models.database import get_db
from app.models.user import User
from app.api.auth import get_current_user, get_password_hash
from pydantic import BaseModel
from typing import List

router = APIRouter()

def require_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != "Admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    return current_user

class HRCreate(BaseModel):
    username: str
    password: str

@router.post("/hr", response_model=dict)
def create_hr(hr_in: HRCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    existing_user = db.query(User).filter(User.username == hr_in.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = get_password_hash(hr_in.password)
    new_user = User(username=hr_in.username, hashed_password=hashed_password, role="HR")
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "HR created successfully", "username": new_user.username}

@router.get("/hr", response_model=List[dict])
def list_hrs(db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    hrs = db.query(User).filter(User.role == "HR").all()
    return [{"id": hr.id, "username": hr.username} for hr in hrs]

@router.post("/sops")
def upload_sop(file: UploadFile = File(...), current_user: User = Depends(require_admin)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    protocols_dir = os.path.join(base_dir, "data", "protocols")
    os.makedirs(protocols_dir, exist_ok=True)
    
    file_path = os.path.join(protocols_dir, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Reload vector store
    from app.scripts.ingest_protocols import ingest_pdfs
    ingest_pdfs()
    from app.services.rag_service import reload_vector_db
    reload_vector_db()
    
    return {"message": "SOP uploaded and processed successfully"}

@router.get("/sops")
def list_sops(current_user: User = Depends(require_admin)):
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    protocols_dir = os.path.join(base_dir, "data", "protocols")
    if not os.path.exists(protocols_dir):
        return []
    sops = [f for f in os.listdir(protocols_dir) if f.endswith(".pdf")]
    return sops

@router.delete("/sops/{filename}")
def delete_sop(filename: str, current_user: User = Depends(require_admin)):
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    protocols_dir = os.path.join(base_dir, "data", "protocols")
    file_path = os.path.join(protocols_dir, filename)
    
    if os.path.exists(file_path):
        os.remove(file_path)
        # Reload vector store
        from app.scripts.ingest_protocols import ingest_pdfs
        ingest_pdfs()
        from app.services.rag_service import reload_vector_db
        reload_vector_db()
        return {"message": "SOP deleted successfully"}
    else:
        raise HTTPException(status_code=404, detail="SOP not found")
