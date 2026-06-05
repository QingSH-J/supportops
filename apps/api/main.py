"""FastAPI application entrypoint: wires up the database and auth routes."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from apps.api.config import settings
from apps.api.database import Base, engine
from apps.api.auth import models  # noqa: F401  (register models on Base before create_all)
from apps.api.auth.routes import router as auth_router
from apps.api.document import models as document_models  # noqa: F401
from apps.api.document.routes import router as document_router
from apps.api.rag.routes import router as rag_router


def ensure_database_extensions() -> None:
    if engine.dialect.name == "postgresql":
        with engine.begin() as connection:
            connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))


# Dev convenience: create tables on startup. Replace with Alembic migrations later.
ensure_database_extensions()
Base.metadata.create_all(bind=engine)

app = FastAPI(title="SupportOps Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.cors_origins.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(document_router)
app.include_router(rag_router)


@app.get("/health")
def health():
    return {"status": "ok"}


if __name__ == "__main__":
    # Run from the repo root: `python -m apps.api.main`
    # (uvicorn needs the import string, not the app object, for --reload to work)
    import uvicorn

    uvicorn.run("apps.api.main:app", host="127.0.0.1", port=8000, reload=True)
