from sqlalchemy.orm import Session

from apps.api.document.models import Document, DocumentChunk




def create_document(
        db: Session,
        user_id: int,
        original_filename: str,
        display_filename: str,
        store_key: str,

        mime_type: str,
        file_size: int,
        sha256_hash: str,

        source_type: str,
        parse_status: str = "pending",
) -> Document:
    """
    Create a new document record in the database.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user who owns the document.
    - original_filename (str): The original filename of the uploaded document.
    - display_filename (str): The filename to display to users (can be same as original or modified).
    - store_key (str): The unique key used to store the file in the storage system.
    - mime_type (str): The MIME type of the document (e.g., "application/pdf").
    - file_size (int): The size of the file in bytes.
    - sha256_hash (str): The SHA-256 hash of the file for integrity verification.
    - source_type (str): The source type of the document (e.g., "upload", "email_attachment").
    - parse_status (str, optional): The parsing status of the document. Defaults to "pending".

    Returns:
    - Document: The newly created Document object.
    """
    new_doc = Document(
        user_id=user_id,
        original_filename=original_filename,
        display_filename=display_filename,
        store_key=store_key,
        mime_type=mime_type,
        file_size=file_size,
        sha256_hash=sha256_hash,
        source_type=source_type,
        parse_status=parse_status
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    return new_doc

def get_document_by_id(db: Session, document_id: int) -> Document:
    """
    Retrieve a document by its ID.

    Args:
    - db (Session): The database session to use for the query.
    - document_id (int): The ID of the document to retrieve.

    Returns:
    - Document: The Document object if found, otherwise None.
    """
    return db.query(Document).filter(Document.id == document_id).first()

def get_document_by_user(db: Session, user_id: int, document_id: int) -> Document:
    """
    Retrieve a document by its ID and user ID.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user who owns the document.
    - document_id (int): The ID of the document to retrieve.

    Returns:
    - Document: The Document object if found and belongs to the user, otherwise None.
    """
    return (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.user_id == user_id,
            Document.is_deleted == False,  # noqa: E712
        )
        .first()
    )

def list_documents_by_user(db: Session, user_id: int, skip: int = 0, limit: int = 100) -> list[Document]:
    """
    List documents belonging to a specific user with pagination.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user whose documents to list.
    - skip (int, optional): The number of records to skip for pagination. Defaults to 0.
    - limit (int, optional): The maximum number of records to return. Defaults to 100.

    Returns:
    - list[Document]: A list of Document objects belonging to the user.
    """
    return (
        db.query(Document)
        .filter(
            Document.user_id == user_id,
            Document.is_deleted == False,  # noqa: E712
        )
        .order_by(Document.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def update_document_parse_status(db: Session, document_id: int, parse_status: str, parser_used: str = None) -> Document:
    """
    Update the parsing status and parser used for a document.

    Args:
    - db (Session): The database session to use for the query.
    - document_id (int): The ID of the document to update.
    - parse_status (str): The new parsing status (e.g., "pending", "success", "failed").
    - parser_used (str, optional): The name of the parser used, if applicable.

    Returns:
    - Document: The updated Document object.
    """
    doc = get_document_by_id(db=db, document_id=document_id)
    if doc:
        doc.parse_status = parse_status
        if parser_used:
            doc.parser_used = parser_used
        db.commit()
        db.refresh(doc)
    return doc

def mark_document_failed(db: Session, document_id: int, parser_used: str | None) -> Document:
    """
    Mark a document's parsing status as failed.

    Args:
    - db (Session): The database session to use for the query.
    - document_id (int): The ID of the document to update.
    - parser_used (str, optional): The name of the parser used, if applicable.

    Returns:
    - Document: The updated Document object with parse_status set to "failed".
    """
    return update_document_parse_status(db=db, document_id=document_id, parse_status="failed", parser_used=parser_used)


def create_chunks(
        db: Session,
        document_id: int,
        user_id: int,
        chunks: list[dict]
) -> list[DocumentChunk]:
    """
    Create multiple document chunks for a given document.

    Args:
    - db (Session): The database session to use for the query.
    - document_id (int): The ID of the document to which the chunks belong.
    - user_id (int): The ID of the user who owns the document.
    - chunks (list[dict]): A list of chunk data dictionaries, each containing:
        - chunk_index (int): The index of the chunk within the document.
        - content (str): The text content of the chunk.
        - page_number (int, optional): The page number the chunk belongs to.
        - section_title (str, optional): The section title the chunk belongs to.
        - token_count (int, optional): The number of tokens in the chunk.
        - embedding (list[float], optional): The vector embedding for the chunk.    
    """
    document = get_document_by_user(
        db=db,
        user_id=user_id,
        document_id=document_id,
    )
    if not document:
        return []

    created_chunks = []
    for chunk_data in chunks:
        chunk = DocumentChunk(
            document_id=document.id,
            user_id=user_id,
            chunk_index=chunk_data.get("chunk_index"),
            content=chunk_data.get("content"),
            page_number=chunk_data.get("page_number"),
            section_title=chunk_data.get("section_title"),
            token_count=chunk_data.get("token_count"),
            embedding=chunk_data.get("embedding")
        )
        db.add(chunk)
        created_chunks.append(chunk)

    db.commit()
    for chunk in created_chunks:
        db.refresh(chunk)
    return created_chunks


def list_chunks_by_document(
        db: Session,
        document_id: int,
        user_id: int,
) -> list[DocumentChunk]:
    """
    List chunks for a document owned by the user.
    """
    document = get_document_by_user(
        db=db,
        user_id=user_id,
        document_id=document_id,
    )
    if not document:
        return []

    return (
        db.query(DocumentChunk)
        .filter(
            DocumentChunk.document_id == document_id,
            DocumentChunk.user_id == user_id,
        )
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )
