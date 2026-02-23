from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.api.chat import router
import os

app = FastAPI(title="MedRAG Advisor (Offline)")


app.include_router(router)


app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def serve_ui():
    return FileResponse(os.path.join("static", "index.html"))