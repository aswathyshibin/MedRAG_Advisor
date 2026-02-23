from fastapi import APIRouter
from pydantic import BaseModel
from app.services.rag_service import answer_question

router = APIRouter()

class Question(BaseModel):
    question: str

@router.post("/ask")
def ask_question(q: Question):
    answer = answer_question(q.question)
    return {"answer": answer}