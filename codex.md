# SupportOps Agent Project Guide

## Project Goal

Build a production-style AI support agent for job applications.

The product should let users upload company knowledge documents, ask support questions, retrieve relevant knowledge with citations, generate answer drafts, create support tickets when confidence is low, and expose traces, cost, latency, and evaluation results.

This project should demonstrate real engineering ability, not only a simple LLM API wrapper.

## Core Features

1. User authentication
2. Document upload and parsing
3. Text chunking and embedding
4. RAG search with Postgres + pgvector
5. Agent response generation with citations
6. Tool calling for ticket creation
7. Human review for AI-generated replies
8. Observability for traces, token cost, latency, and failures
9. Evaluation dataset and regression tests
10. Internet deployment

## Recommended Tech Stack

Frontend:

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui

Backend:

- FastAPI
- Python 3.12
- SQLAlchemy
- Alembic
- Pydantic
- PyJWT
- OpenAI API
- LangGraph or a small custom agent state machine

Database:

- PostgreSQL
- pgvector

Local infrastructure:

- Docker Compose for Postgres + pgvector
- Python virtual environment for FastAPI development

## Repository Structure

```text
supportops-agent/
├── codex.md
├── README.md
├── docker-compose.yml
├── .env.example
│
├── apps/
│   ├── web/
│   │   ├── package.json
│   │   ├── next.config.ts
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── lib/
│   │   │   └── types/
│   │   └── public/
│   │
│   └── api/
│       ├── requirements.txt
│       ├── requirements-dev.txt
│       ├── alembic.ini
│       ├── app/
│       │   ├── main.py
│       │   ├── config.py
│       │   ├── database.py
│       │   ├── auth/
│       │   ├── documents/
│       │   ├── rag/
│       │   ├── agent/
│       │   ├── chat/
│       │   ├── tickets/
│       │   ├── evals/
│       │   ├── observability/
│       │   └── common/
│       ├── migrations/
│       └── tests/
│
├── evals/
├── docs/
└── infra/
```

## Backend Module Pattern

Each FastAPI domain module should follow this structure when useful:

```text
module/
├── routes.py
├── service.py
├── repository.py
├── models.py
├── schemas.py
└── dependencies.py
```

Responsibilities:

- `routes.py`: HTTP layer. Defines FastAPI routes, request parsing, dependency injection, and response models.
- `service.py`: Business logic. Handles use cases, validation rules, workflows, and calls repositories or external services.
- `repository.py`: Database access. Contains SQLAlchemy queries and persistence logic.
- `models.py`: SQLAlchemy models.
- `schemas.py`: Pydantic request and response schemas.
- `dependencies.py`: FastAPI dependencies such as current user, permission checks, and shared guards.

Do not put business logic directly into `routes.py`.

## Spring Mapping

For users familiar with Spring Boot:

```text
Spring Controller  -> FastAPI routes.py
Spring Service     -> FastAPI service.py
Spring Repository  -> FastAPI repository.py
Spring Entity      -> SQLAlchemy models.py
Spring DTO         -> Pydantic schemas.py
```

## Backend Domains

### auth

Purpose:

- Register users
- Log users in
- Hash passwords
- Generate and verify JWT tokens
- Provide `get_current_user`

Files:

```text
auth/
├── routes.py
├── service.py
├── repository.py
├── models.py
├── schemas.py
├── security.py
└── dependencies.py
```

Use `PyJWT` for JWT. Import it as:

```python
import jwt
```

Use timezone-aware UTC datetimes:

```python
from datetime import datetime, timezone

now = datetime.now(timezone.utc)
```

Do not use deprecated `datetime.utcnow()`.

### documents

Purpose:

- Upload documents
- Parse PDF, Markdown, text, and web content
- Split text into chunks
- Store original documents and chunks
- Generate embeddings for chunks

### rag

Purpose:

- Embed user questions
- Retrieve similar document chunks from pgvector
- Apply metadata filters such as `user_id`, `workspace_id`, or `document_id`
- Return citations with source title, chunk id, and score

### agent

Purpose:

- Decide whether to answer directly or create a ticket
- Call tools
- Generate answer drafts with citations
- Enforce policies such as "do not answer without enough context"

The first version can be a small explicit state machine. LangGraph can be added when workflows become more complex.

### tickets

Purpose:

- Create tickets
- Update ticket status
- Store AI-generated summary and source conversation
- Support human review

### observability

Purpose:

- Store model calls
- Store retrieved chunks
- Store tool calls
- Track latency, token usage, cost, errors, and confidence

### evals

Purpose:

- Run a small regression dataset against the agent
- Check answer correctness, citation quality, hallucination risk, and ticket-routing behavior

## Database Guidelines

Use PostgreSQL as the main database.

Use `pgvector` for embeddings.

Example vector table shape:

```sql
create table document_chunks (
  id uuid primary key,
  document_id uuid not null,
  user_id uuid not null,
  content text not null,
  source_title text,
  source_url text,
  chunk_index integer not null,
  embedding vector(1536),
  created_at timestamptz not null default now()
);
```

Query pattern:

```sql
select id, content, source_title
from document_chunks
where user_id = :user_id
order by embedding <-> :query_embedding
limit 5;
```

## Environment Variables

Backend `.env` should include:

```env
DATABASE_URL=postgresql+psycopg://supportops:supportops_password@localhost:5432/supportops_agent
JWT_SECRET_KEY=change-me
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
OPENAI_API_KEY=your-openai-api-key
```

For local terminal use:

```bash
export DATABASE_URL="postgresql+psycopg://supportops:supportops_password@localhost:5432/supportops_agent"
```

## Local Development Commands

Create and activate Python virtual environment:

```bash
cd apps/api
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

Run FastAPI:

```bash
uvicorn app.main:app --reload
```

Run Postgres + pgvector:

```bash
docker compose up -d
```

Check Docker services:

```bash
docker compose ps
```

Stop Docker services:

```bash
docker compose down
```

## Dependency Notes

Use this psycopg dependency:

```text
psycopg[binary]>=3.2.13,<3.4
```

Do not pin to `psycopg[binary]==3.2.3`, because that version may not be available for the current Python and platform combination.

## API Style

Use REST endpoints for the first version.

Suggested routes:

```text
POST   /auth/register
POST   /auth/login
GET    /auth/me

POST   /documents
GET    /documents
GET    /documents/{document_id}
DELETE /documents/{document_id}

POST   /chat/sessions
GET    /chat/sessions
POST   /chat/sessions/{session_id}/messages

GET    /tickets
POST   /tickets
PATCH  /tickets/{ticket_id}

GET    /observability/traces
GET    /observability/traces/{trace_id}

POST   /evals/run
GET    /evals/runs
```

## Coding Rules

- Keep code simple and explicit.
- Prefer clear service functions over clever abstractions.
- Keep HTTP logic in `routes.py`.
- Keep business logic in `service.py`.
- Keep database queries in `repository.py`.
- Use Pydantic schemas for API inputs and outputs.
- Use SQLAlchemy models for database tables.
- Use Alembic migrations for schema changes.
- Use timezone-aware datetimes.
- Use typed Python where practical.
- Raise `HTTPException` at the route or service boundary when returning API errors.
- Do not swallow exceptions silently.
- Add tests for auth, RAG retrieval, ticket creation, and agent routing.

## First Implementation Milestone

Build this first:

1. `docker-compose.yml` with Postgres + pgvector
2. FastAPI app bootstrapping
3. Database connection
4. Auth register/login/me
5. Document chunk model
6. One endpoint to insert a test document chunk
7. One endpoint to search chunks by vector

After that, build chat and agent logic.

## Resume Summary

This is a job-seeking portfolio project. Prioritize features that show real production engineering:

- Authentication
- RAG
- Tool calling
- Human review
- Evaluation
- Observability
- Deployment

Avoid making the first version too broad. A focused support-ticket agent is stronger than a vague general-purpose agent.
