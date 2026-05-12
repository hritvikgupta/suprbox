from pydantic import BaseModel, Field
from typing import Any


class IngestRequest(BaseModel):
    document_id: int
    user_id: int


class IngestResponse(BaseModel):
    document_id: int
    memories_inserted: int


class QueryRequest(BaseModel):
    user_id: int
    vault_id: int
    question: str
    top_k: int = 8


class Citation(BaseModel):
    memory_id: int
    document_id: int
    page: int | None
    snippet: str
    source_meta: dict[str, Any] = Field(default_factory=dict)
    score: float


class QueryResponse(BaseModel):
    answer: str
    citations: list[Citation]
    trace: dict[str, Any]
