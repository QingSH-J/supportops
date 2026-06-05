from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from apps.api.auth.models import User
from apps.api.database import get_db
from apps.api.document.repository import list_chunks_by_document, list_documents_by_user
from apps.api.document.schemas import DocumentChunkResponse, DocumentResponse
from apps.api.document.service import ingest_document
from apps.api.auth.dependencies import get_current_user
router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List documents owned by the current user.

    Args:
    - db (Session): The database session provided by FastAPI dependency injection.
    - current_user (User): The authenticated user provided by JWT dependency injection.

    Returns:
    - list[DocumentResponse]: The user's uploaded documents ordered by creation time.
    """
    return list_documents_by_user(
        db=db,
        user_id=current_user.id,
    )


@router.post("/document", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
def create_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        file_name = file.filename or "untitled.pdf"
        file_bytes = file.file.read()
        document = ingest_document(
            db=db,
            current_user_id=current_user.id,
            file_name=file_name,
            content_type=file.content_type,
            file_bytes=file_bytes,
        )
        return document
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{document_id}/chunks", response_model=list[DocumentChunkResponse])
def list_document_chunks(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_chunks_by_document(
        db=db,
        document_id=document_id,
        user_id=current_user.id,
    )


