from datetime import datetime

from pydantic import BaseModel


class DocumentResponse(BaseModel):
    id: int
    user_id: int
    original_filename: str
    display_filename: str
    store_key: str
    mime_type: str
    file_size: int
    sha256_hash: str
    source_type: str
    parse_status: str
    parser_used: str | None = None
    page_count: int | None = None
    language: str | None = None
    is_deleted: bool
    created_at: datetime
    updated_at: datetime | None = None

    class Config:
        from_attributes = True


class DocumentChunkResponse(BaseModel):
    id: int
    document_id: int
    user_id: int
    chunk_index: int
    content: str
    page_number: int | None = None
    section_title: str | None = None
    token_count: int | None = None

    class Config:
        from_attributes = True
