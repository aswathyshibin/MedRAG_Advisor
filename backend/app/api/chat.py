from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from app.services.rag_service import answer_question
from app.models.user import User
from app.api.auth import get_current_user

router = APIRouter()

def require_doctor(current_user: User = Depends(get_current_user)):
    if current_user.role != "Doctor":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    return current_user

class Question(BaseModel):
    question: str

@router.post("/ask")
def ask_question(q: Question, current_user: User = Depends(require_doctor)):
    answer = answer_question(q.question)
    return {"answer": answer}