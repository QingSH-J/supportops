from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from apps.api.auth.dependencies import get_current_user
from apps.api.auth.models import User
from apps.api.database import get_db
from apps.api.rag.schemas import RagSearchRequest, RagSearchResponse
from apps.api.rag.service import search_knowledge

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
