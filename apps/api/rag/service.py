
from sqlalchemy.orm import Session

from apps.api.common.embedding import embedding_query
from apps.api.common.llm import generate_answer
from apps.api.rag.repository import search_similarity
from apps.api.rag.schemas import (
    RagAnswerRequest,
    RagAnswerResponse,
    RagSearchRequest,
    RagSearchResponse,
    RetrievedChunk,
)
from apps.api.common.llm import generate_answer
from apps.api.rag.prompts import build_rag_user_prompt, RAG_SYSTEM_PROMPT

def search_knowledge(
    db: Session,
    *,
    user_id: int,
    payload: RagSearchRequest,
) -> RagSearchResponse:
    """
    Search the user's embedded document chunks for relevant context.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user performing the search.
    - payload (RagSearchRequest): The search request containing question, top_k, and optional document filter.

    Returns:
    - RagSearchResponse: The search response containing retrieved chunks and citation metadata.

    Raises:
    - ValueError: If the query embedding cannot be generated.
    """
    query_vector = embedding_query(payload.question)
    if not query_vector:
        raise ValueError("Unable to create embedding for the question.")

    rows = search_similarity(
        db=db,
        user_id=user_id,
        query_vector=query_vector,
        top_k=payload.top_k,
        document_id=payload.document_id,
    )

    chunks = [
        RetrievedChunk(
            chunk_id=chunk.id,
            document_id=chunk.document_id,
            chunk_index=chunk.chunk_index,
            source_title=source_title,
            page_number=chunk.page_number,
            score=_distance_to_score(distance),
            content=chunk.content,
        )
        for chunk, source_title, distance in rows
    ]

    return RagSearchResponse(
        question=payload.question,
        top_k=payload.top_k,
        result_count=len(chunks),
        chunks=chunks,
    )


def _distance_to_score(distance: float) -> float:
    """
    Convert pgvector cosine distance into a frontend-friendly similarity score.

    Args:
    - distance (float): The cosine distance returned by pgvector.

    Returns:
    - float: A score between 0.0 and 1.0, where higher means more similar.
    """
    return max(0.0, min(1.0, 1.0 - float(distance)))



def answer_question(
        db: Session,
        user_id: int,
        payload: RagAnswerRequest,
) -> RagAnswerResponse:
    """
    Answer a question using retrieved chunks as context.

    This is a placeholder implementation. In a real application, this would
    involve passing the retrieved chunks to an LLM to generate an answer.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user performing the search.
    - payload (RagAnswerRequest): The request containing question, top_k, and optional document filter.

    Returns:
    - RagAnswerResponse: The response containing the answer and citations.
    """

    search_response = search_knowledge(
        db=db,
        user_id=user_id,
        payload=RagSearchRequest(
            question=payload.question,
            top_k=payload.top_k,
            document_id=payload.document_id,
        ),
    )

    prompt = build_rag_user_prompt(
        question=payload.question,
        chunks=search_response.chunks,
    )

    answer = generate_answer(
        prompt=prompt,
        system_prompt=RAG_SYSTEM_PROMPT
    )

    return RagAnswerResponse(
        question=payload.question,
        answer=answer,
        citations=search_response.chunks,
    )