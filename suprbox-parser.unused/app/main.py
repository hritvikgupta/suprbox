from fastapi import FastAPI
from .db import init_db
from .routes import ingest, query


app = FastAPI(title="Suprbox Parser (internal)")
app.include_router(ingest.router)
app.include_router(query.router)


@app.on_event("startup")
def _startup() -> None:
    init_db()


@app.get("/health")
def health() -> dict:
    return {"ok": True}
