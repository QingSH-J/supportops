from io import BytesIO
import hashlib
from pathlib import Path
import uuid

from pypdf import PdfReader
from sqlalchemy.orm import Session

from apps.api.document.models import Document
from apps.api.document.repository import create_document, create_chunks, update_document_parse_status
from apps.api.document.chunker import chunk_pages
from apps.api.document.parser import parse_pdf
from apps.api.common.embedding import embedding_document


STORAGE_ROOT = Path("storage")
ALLOWED_PDF_CONTENT_TYPES = {"application/pdf", "application/octet-stream"}


def ingest_document(db: Session, 
    current_user_id: int, 
    file_name: str,
    content_type: str | None,
    file_bytes: bytes
    ) -> Document:
    """
    Ingest a document into the system.

    Args:
        db (Session): The database session to use for the query.
        current_user_id (int): The ID of the user uploading the document.
        file_name (str): The original filename of the uploaded document.
        content_type (str | None): The MIME type of the uploaded document, if provided.
        file_bytes (bytes): The raw bytes of the uploaded document.

    Returns:
        Document: The newly created Document object representing the ingested document.
    """
    if not _validate_file(file_name=file_name, content_type=content_type, file_bytes=file_bytes):
        raise ValueError("Invalid or unsupported file type. Only PDF files are allowed.")
    
    store_key = _generate_store_key(
        file_name=file_name,
        current_user_id=current_user_id,
    )
    _save_document(file_bytes=file_bytes, store_key=store_key)

    document: Document | None = None
    try:
        document = create_document(
            db=db,
            user_id=current_user_id,
            original_filename=file_name,
            display_filename=file_name,
            store_key=store_key,
            mime_type=content_type or "application/pdf",
            file_size=len(file_bytes),
            sha256_hash=hashlib.sha256(file_bytes).hexdigest(),
            source_type="upload",
        )
        pages = parse_pdf(file_bytes)
        chunks = chunk_pages(pages)

        if not chunks:
            update_document_parse_status(
                db=db,
                document_id=document.id,
                parse_status="needs_ocr",
                parser_used="pypdf",
            )
            return document

        texts = [chunk.content for chunk in chunks]
        embeddings = embedding_document(texts)

        if len(embeddings) != len(chunks):
            raise ValueError("Embedding count does not match chunk count.")

        create_chunks(
            db=db,
            document_id=document.id,
            user_id=current_user_id,
            chunks=[
                {
                    "chunk_index": chunk.chunk_index,
                    "content": chunk.content,
                    "page_number": chunk.page_number,
                    "token_count": chunk.token_count,
                    "embedding": embeddings[i]
                }
                for i, chunk in enumerate(chunks)
            ],
        )
        update_document_parse_status(
            db=db,
            document_id=document.id,
            parse_status="success",
            parser_used="pypdf",
        )
    except Exception:
        if document is None:
            _delete_document_file(store_key=store_key)
        else:
            update_document_parse_status(
                db=db,
                document_id=document.id,
                parse_status="failed",
                parser_used="pypdf",
            )
        raise

    return document


def _validate_file(file_name: str, content_type: str | None, file_bytes: bytes) -> bool:
    """
    Validate the uploaded file based on its name and content type.

    Args:
        file_name (str): The original filename of the uploaded document.
        content_type (str | None): The MIME type of the uploaded document, if provided.
        file_bytes (bytes): The raw bytes of the uploaded document.

    Returns:
        bool: True if the file is valid and supported, False otherwise.
    """
    if not file_name or not file_name.lower().endswith(".pdf"):
        return False

    if content_type and content_type.lower() not in ALLOWED_PDF_CONTENT_TYPES:
        return False

    if not file_bytes.startswith(b"%PDF-"):
        return False

    try:
        reader = PdfReader(BytesIO(file_bytes))
        _ = len(reader.pages)
        return True
    except Exception:
        return False


def _generate_store_key(file_name: str, current_user_id: int) -> str:
    """
    Generate a unique store key for the uploaded document.

    Args:
        file_name (str): The original filename of the uploaded document.
        current_user_id (int): The ID of the user uploading the document.

    Returns:
        str: A unique store key for the uploaded document.
    """
    ext = Path(file_name).suffix.lower()
    if ext != ".pdf":
        ext = ".pdf"

    file_uuid = uuid.uuid4().hex
    return f"documents/user_{current_user_id}/{file_uuid}{ext}"


def _save_document(file_bytes: bytes, store_key: str) -> None:
    """
    Save the uploaded document to the storage backend.

    Args:
        file_bytes (bytes): The raw bytes of the uploaded document.
        store_key (str): The unique store key for the uploaded document.
    """
    # Implement the logic to save the document to the storage backend
    path = STORAGE_ROOT / store_key
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(file_bytes)


def _delete_document_file(store_key: str) -> None:
    """
    Delete the document file from the storage backend.
    
    Args:
        store_key (str): The unique store key for the document to be deleted.
    """
    path = STORAGE_ROOT / store_key
    if path.exists():
        path.unlink()
