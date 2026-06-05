from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from apps.api.auth.dependencies import get_current_user
from apps.api.auth.models import User
from apps.api.database import get_db
from apps.api.rag.schemas import (
    RagAnswerRequest,
    RagAnswerResponse,
    RagSearchRequest,
    RagSearchResponse,
)
from apps.api.rag.service import answer_question, search_knowledge, answer_question_stream

router = APIRouter(prefix="/rag", tags=["rag"])


@router.post("/search", response_model=RagSearchResponse)
def search_rag(
    payload: RagSearchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Search the current user's knowledge base for chunks relevant to a question.

    Args:
    - payload (RagSearchRequest): The request body containing question, top_k, and optional document filter.
    - db (Session): The database session provided by FastAPI dependency injection.
    - current_user (User): The authenticated user provided by JWT dependency injection.

    Returns:
    - RagSearchResponse: The RAG search response containing retrieved chunks and citations.

    Raises:
    - HTTPException: Returns 400 if the query embedding or search request is invalid.
    """
    try:
        return search_knowledge(
            db=db,
            user_id=current_user.id,
            payload=payload,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )


@router.post("/answer", response_model=RagAnswerResponse)
def answer_rag(
    payload: RagAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Answer a question using the current user's retrieved document chunks.

    Args:
    - payload (RagAnswerRequest): The request body containing question, top_k, and optional document filter.
    - db (Session): The database session provided by FastAPI dependency injection.
    - current_user (User): The authenticated user provided by JWT dependency injection.

    Returns:
    - RagAnswerResponse: The generated answer and the chunks used as citations.

    Raises:
    - HTTPException: Returns 400 if the request is invalid, or 503 if the LLM provider is unavailable.
    """
    try:
        return answer_question(
            db=db,
            user_id=current_user.id,
            payload=payload,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )


@router.post("/answer/stream")
@router.post("/answer-stream")
def answer_rag_stream(
    payload: RagAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Stream an answer to a question using the current user's retrieved document chunks.

    Args:
    - payload (RagAnswerRequest): The request body containing question, top_k, and optional document filter.
    - db (Session): The database session provided by FastAPI dependency injection.
    - current_user (User): The authenticated user provided by JWT dependency injection.

    Returns:
    - StreamingResponse: A streaming response that yields the generated answer tokens as they are produced.

    Raises:
    - HTTPException: Returns 400 if the request is invalid, or 503 if the LLM provider is unavailable.
    """
    return StreamingResponse(
        answer_question_stream(
            db=db,
            user_id=current_user.id,
            payload=payload,
        ),
        media_type="text/plain",
    )
