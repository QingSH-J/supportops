from sqlalchemy.orm import Session

from apps.api.document.models import DocumentChunk, Document

SearchSimilarityRow = tuple[DocumentChunk, str, float]


def search_similarity(
    db: Session,
    *,
    user_id: int,
    query_vector: list[float],
    top_k: int = 5,
    document_id: int | None = None,
) -> list[SearchSimilarityRow]:
    """
    Search for similar chunks based on cosine similarity.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user performing the search.
    - query_vector (list[float]): The vector representation of the search query.
    - top_k (int): The number of top results to return.
    - document_id (int | None): Optional document ID used to restrict the search to one document.

    Returns:
    - list[SearchSimilarityRow]: A list of rows containing DocumentChunk, source title, and cosine distance.
    """
    distance = DocumentChunk.embedding.cosine_distance(query_vector)

    query = (
        db.query(
            DocumentChunk,
            Document.display_filename,
            distance.label("distance"),
        )
        .join(Document, Document.id == DocumentChunk.document_id)
        .filter(
            DocumentChunk.user_id == user_id,
            Document.user_id == user_id,
            DocumentChunk.embedding.isnot(None),
            Document.is_deleted == False,  # noqa: E712
        )
    )

    if document_id is not None:
        query = query.filter(DocumentChunk.document_id == document_id)

    return query.order_by(distance).limit(top_k).all()
