from fastapi import FastAPI, Depends
from dependencies.dependencies import database
from config.Config import settings
from sqlmodel import Session
from routes.estoqueequipamento_routes import estoqueequipamento_router
from routes.Equipamento_routes import equipamento_rauter
from routes.usuario_routes import usuario_router
from routes.emprestimo_routes import emprestimo_router
from routes.authroutes import auth_router
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

app = FastAPI(
    title="Minha PI",
    description="Primeira API desenvolvida por Guilherme",
    version="1.0.0"
)
BASE_DIR = Path(__file__).resolve().parent

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(estoqueequipamento_router)
app.include_router(equipamento_rauter)
app.include_router(usuario_router)
app.include_router(emprestimo_router)
app.include_router(auth_router)


app.mount(
    "/frontend",
    StaticFiles(directory=BASE_DIR / "frontend"),
    name="frontend"
)

@app.get("/")
def pagina_inicial():   
    return FileResponse(BASE_DIR / "frontend" / "index.html")