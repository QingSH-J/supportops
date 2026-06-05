from sqlalchemy.orm import Session

from apps.api.common.embedding import embedding_query
from apps.api.common.llm import generate_answer, generate_answer_stream
from apps.api.rag.prompts import RAG_SYSTEM_PROMPT, build_rag_user_prompt
from apps.api.rag.repository import search_similarity
from apps.api.rag.schemas import (
    RagAnswerRequest,
    RagAnswerResponse,
    RagSearchRequest,
    RagSearchResponse,
    RetrievedChunk,
)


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
    *,
    user_id: int,
    payload: RagAnswerRequest,
) -> RagAnswerResponse:
    """
    Answer a question using retrieved chunks as context.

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

    if not search_response.chunks:
        return RagAnswerResponse(
            question=payload.question,
            answer="I do not have enough information in the uploaded documents to answer this question.",
            citations=[],
        )

    prompt = build_rag_user_prompt(
        question=payload.question,
        chunks=search_response.chunks,
    )

    answer = generate_answer(
        system_prompt=RAG_SYSTEM_PROMPT,
        user_prompt=prompt,
    )

    return RagAnswerResponse(
        question=payload.question,
        answer=answer,
        citations=search_response.chunks,
    )


def answer_question_stream(
    db: Session,
    *,
    user_id: int,
    payload: RagAnswerRequest,
):
    """
    Stream an answer to a question using retrieved chunks as context.

    Args:
    - db (Session): The database session to use for the query.
    - user_id (int): The ID of the user performing the search.
    - payload (RagAnswerRequest): The request containing question, top_k, and optional document filter.

    Yields:
    - str: Chunks of the generated answer as they are produced by the LLM.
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

    if not search_response.chunks:
        yield "I do not have enough information in the uploaded documents to answer this question."
        return

    prompt = build_rag_user_prompt(
        question=payload.question,
        chunks=search_response.chunks,
    )

    yield from generate_answer_stream(
        system_prompt=RAG_SYSTEM_PROMPT,
        user_prompt=prompt,
    )
