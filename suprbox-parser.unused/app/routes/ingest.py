"""POST /ingest — pull a doc's extracted text out of `document_index` and
populate the `memories` table.  Idempotent: deletes any existing memories
for this document_id first."""

import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..auth import require_internal_token
from ..db import get_db
from ..schemas import IngestRequest, IngestResponse
from ..pipeline.chunker import chunk_text, page_for_offset
from ..pipeline.enrich import enrich


router = APIRouter(tags=["ingest"], dependencies=[Depends(require_internal_token)])


@router.post("/ingest", response_model=IngestResponse)
def ingest(req: IngestRequest, db: Session = Depends(get_db)):
    row = db.execute(text("""
        SELECT extracted_text, page_offsets
        FROM document_index
        WHERE document_id = :id
    """), dict(id=req.document_id)).mappings().first()

    if not row:
        raise HTTPException(404, "document_index not found for document_id")

    raw_text: str = row["extracted_text"] or ""
    try:
        page_offsets = json.loads(row["page_offsets"] or "[]")
        page_offsets = [tuple(p) for p in page_offsets]
    except (json.JSONDecodeError, TypeError):
        page_offsets = []

    if not raw_text.strip():
        # Nothing to index — wipe any stale memories anyway and exit cleanly.
        db.execute(text("DELETE FROM memories WHERE document_id = :id"),
                   dict(id=req.document_id))
        db.commit()
        return IngestResponse(document_id=req.document_id, memories_inserted=0)

    chunks = chunk_text(raw_text)
    enrichments = enrich(chunks)

    db.execute(text("DELETE FROM memories WHERE document_id = :id"),
               dict(id=req.document_id))

    inserted = 0
    for chunk, enr in zip(chunks, enrichments):
        page = page_for_offset(chunk.start, page_offsets) if page_offsets else None
        db.execute(text("""
            INSERT INTO memories
              (document_id, user_id, block_type, text, summary, entities, page, source_meta)
            VALUES
              (:doc, :uid, 'paragraph', :txt, :sm, CAST(:ent AS jsonb), :page, CAST(:meta AS jsonb))
        """), dict(
            doc=req.document_id,
            uid=req.user_id,
            txt=chunk.text,
            sm=enr["summary"],
            ent=json.dumps(enr["entities"]),
            page=page,
            meta=json.dumps({"start": chunk.start, "end": chunk.end}),
        ))
        inserted += 1

    db.commit()
    return IngestResponse(document_id=req.document_id, memories_inserted=inserted)


@router.delete("/ingest/{document_id}", dependencies=[Depends(require_internal_token)])
def delete_doc_memories(document_id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM memories WHERE document_id = :id"),
               dict(id=document_id))
    db.commit()
    return {"deleted_for": document_id}
