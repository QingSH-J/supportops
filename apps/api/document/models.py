from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from apps.api.database import Base
from sqlalchemy.dialects.postgresql import JSONB
from datetime import datetime, timezone


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    original_filename = Column(String(255), nullable=False)
    display_filename = Column(String(255), nullable=False)
    store_key = Column(String(255), unique=True, nullable=False, index=True)

    mime_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    sha256_hash = Column(String(64), nullable=False)

    source_type = Column(String(50), nullable=False)  # e.g., "upload", "email_attachment", etc.
    parse_status = Column(String(20), nullable=False, default="pending")  # e.g., "pending", "success", "failed"
    parser_used = Column(String(50), nullable=True)  # e.g., "pdf_parser_v1", "docx_parser_v2", etc.

    page_count = Column(Integer, nullable=True)
    language = Column(String(20), nullable=True)  # e.g., "en", "zh", etc.

    metadata_ = Column("metadata", JSONB, nullable=False, default=dict)
    is_deleted = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), nullable=True, onupdate=lambda: datetime.now(timezone.utc))

    chunks = relationship("DocumentChunk", back_populates="document")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)

    page_number = Column(Integer, nullable=True)
    section_title = Column(String(255), nullable=True)
    token_count = Column(Integer, nullable=True)

    embedding = Column(Vector(1024), nullable=True)

    metadata_ = Column("metadata", JSONB, nullable=False, default=dict)

    document = relationship("Document", back_populates="chunks")