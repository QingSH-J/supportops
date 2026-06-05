

from dataclasses import dataclass
from apps.api.document.parser import ParsePage

@dataclass
class ChunkText:
    chunk_index: int
    content: str
    page_number: int | None
    token_count: int


def chunk_pages(
        pages: list[ParsePage],
        max_tokens_per_chunk: int = 1200,
        overlap_tokens: int = 200
) -> list[ChunkText]:
    """
    Chunk the parsed pages into smaller pieces based on token limits.

    Args:
        pages (list[ParsePage]): The list of parsed pages to be chunked.
        max_tokens_per_chunk (int): The maximum number of tokens allowed in each chunk.
        overlap_tokens (int): The number of tokens to overlap between consecutive chunks.

    Returns:
        list[ChunkText]: A list of ChunkText objects representing the chunked content.
    """
    chunks = []
    chunk_index = 0

    for page in pages:
        tokens = page.text.split()  # Simple tokenization by whitespace
        start = 0
        while start < len(tokens):
            end = min(start + max_tokens_per_chunk, len(tokens))
            chunk_content = " ".join(tokens[start:end])
            token_count = end - start

            chunks.append(ChunkText(
                chunk_index=chunk_index,
                content=chunk_content,
                page_number=page.page_number,
                token_count=token_count
            ))

            chunk_index += 1
            start += max_tokens_per_chunk - overlap_tokens  # Move start forward with overlap

    return chunks

