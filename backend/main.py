from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Tapicería API",
    description="Backend del Gestor de Inventario para Tapicería El Roble",
    version="0.1.0",
)

# CORS para permitir el frontend en GitHub Pages
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción restringir al dominio del frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "status": "ok",
        "message": "Backend de Tapicería funcionando 🚀",
        "version": "0.1.0",
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}