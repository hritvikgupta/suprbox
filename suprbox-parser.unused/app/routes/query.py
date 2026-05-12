"""POST /vault-query — vault-scoped hybrid recall + Cohere rerank + Grok synth.

Vault scoping is enforced in SQL: every recall query includes
  WHERE user_id = :uid AND vault_id = :vid
so even if a wrong vault_id is passed in, no cross-vault rows can be returned."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import require_internal_token
from ..db import get_db
from ..schemas import QueryRequest, QueryResponse, Citation
from ..pipeline.enrich import extract_query_entities
from ..pipeline.retrieve import vault_recall
from ..pipeline.rerank import rerank
from ..pipeline.synthesize import synthesize


router = APIRouter(tags=["query"], dependencies=[Depends(require_internal_token)])


@router.post("/vault-query", response_model=QueryResponse)
def vault_query(req: QueryRequest, db: Session = Depends(get_db)):
    parsed = extract_query_entities(req.question)
    entities = (parsed.get("entities") or []) + (parsed.get("keywords") or [])

    candidates = vault_recall(
        db=db,
        user_id=req.user_id,
        vault_id=req.vault_id,
        question=req.question,
        entities=entities,
    )

    reranked = rerank(req.question, candidates, top_n=req.top_k)

    answer, cited_ids = synthesize(req.question, reranked)

    by_id = {c["id"]: c for c in reranked}
    citations = [
        Citation(
            memory_id=by_id[mid]["id"],
            document_id=by_id[mid]["document_id"],
            page=by_id[mid].get("page"),
            snippet=(by_id[mid]["text"] or "")[:300],
            source_meta=by_id[mid].get("source_meta") or {},
            score=float(by_id[mid].get("rerank_score", by_id[mid].get("rrf_score", 0.0))),
        )
        for mid in cited_ids if mid in by_id
    ]

    return QueryResponse(
        answer=answer,
        citations=citations,
        trace={
            "query_entities": entities,
            "candidates": len(candidates),
            "reranked": len(reranked),
            "cited": len(citations),
        },
    )
