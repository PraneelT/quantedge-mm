"""
QuantEdge MM — Avellaneda-Stoikov Market Making Simulator
FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import simulation_routes, news_routes, markets_routes

app = FastAPI(
    title="QuantEdge MM — A-S Market Making Simulator",
    description=(
        "Production-grade Avellaneda-Stoikov market making simulator "
        "supporting Indian (NSE/BSE/MCX) and global markets. "
        "Features GBM price dynamics, optimal quote placement, "
        "Poisson fill simulation, and AI-powered news shock engine."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite dev server
        "http://localhost:3000",   # CRA / fallback
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(simulation_routes.router)
app.include_router(news_routes.router)
app.include_router(markets_routes.router)


@app.get("/", tags=["health"])
def root() -> dict:
    return {
        "service": "QuantEdge MM",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
        "markets": "/markets",
    }


@app.get("/health", tags=["health"])
def health() -> dict:
    return {"status": "healthy"}
