"""
Prompts for RAG (Retrieval-Augmented Generation) operations, including templates for query generation and response generation.
"""

# apps/api/rag/prompts.py

from apps.api.rag.schemas import RetrievedChunk


RAG_SYSTEM_PROMPT = """
You are SupportOps Agent, an AI assistant for customer support teams.

Answer the user's question using only the provided context chunks.
Do not use outside knowledge.
If the context does not contain enough information, say that you do not have enough information in the uploaded documents.
Be concise, accurate, and practical.

Citation rules:
- Cite sources using [chunk:<chunk_id>].
- Only cite chunk IDs that appear in the provided context.
- Do not invent citations.
""".strip()


def build_rag_user_prompt(
    *,
    question: str,
    chunks: list[RetrievedChunk],
) -> str:
    context = "\n\n".join(
        _format_chunk_for_prompt(chunk)
        for chunk in chunks
    )

    return f"""
User question:
{question}

Context chunks:
{context}

Write the final answer now.
""".strip()


def _format_chunk_for_prompt(chunk: RetrievedChunk) -> str:
    page = chunk.page_number if chunk.page_number is not None else "unknown"

    return f"""
[chunk:{chunk.chunk_id}]
Source: {chunk.source_title}
Page: {page}
Content:
{chunk.content}
""".strip()