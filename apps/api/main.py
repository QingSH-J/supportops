"""FastAPI application entrypoint: wires up the database and auth routes."""

from fastapi import FastAPI

from apps.api.database import Base, engine
from apps.api.auth import models  # noqa: F401  (register models on Base before create_all)
from apps.api.auth.routes import router as auth_router

# Dev convenience: create tables on startup. Replace with Alembic migrations later.
Base.metadata.create_all(bind=engine)

app = FastAPI(title="SupportOps Agent API")

app.include_router(auth_router)


@app.get("/health")
def health():
    return {"status": "ok"}
