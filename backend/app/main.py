from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
import os

from app.models.database import engine, Base, SessionLocal
from app.models.user import User
from app.api.auth import router as auth_router, get_password_hash
from app.api.admin import router as admin_router
from app.api.hr import router as hr_router
from app.api.chat import router as chat_router

app = FastAPI(title="MedRAG Advisor (Offline)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        admin_user = User(
            username="admin",
            hashed_password=get_password_hash("admin@123"),
            role="Admin"
        )
        db.add(admin_user)
        db.commit()
    db.close()

app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(admin_router, prefix="/admin", tags=["admin"])
app.include_router(hr_router, prefix="/hr", tags=["hr"])
app.include_router(chat_router, tags=["chat"])

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
def serve_ui():
    return FileResponse(os.path.join("static", "index.html"))