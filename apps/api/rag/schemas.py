from pydantic import BaseModel, Field


class RagSearchRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)
    document_id: int | None = None


class RetrievedChunk(BaseModel):
    chunk_id: int
    document_id: int
    chunk_index: int
    source_title: str
    page_number: int | None = None
    score: float
    content: str


class RagSearchResponse(BaseModel):
    question: str
    top_k: int
    result_count: int
    chunks: list[RetrievedChunk]

class RagAnswerRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)
    document_id: int | None = None


class RagAnswerResponse(BaseModel):
    question: str
    answer: str
    citations: list[RetrievedChunk]