from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import api
from .config import get_settings
from .db import Base, SessionLocal, engine
from .seed_data import seed
from .sie import SIEGateway


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed(db)
    finally:
        db.close()
    app.state.gateway = SIEGateway(get_settings())
    yield
    if getattr(app.state, "gateway", None):
        app.state.gateway.close()


app = FastAPI(
    title="OrderMind AI",
    description="Autonomous B2B order desk for distributors.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api.router)


@app.get("/")
def root():
    return {"service": "OrderMind AI", "docs": "/docs", "health": "/api/health"}
