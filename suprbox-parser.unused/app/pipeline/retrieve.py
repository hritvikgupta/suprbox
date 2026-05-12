"""Vault-scoped hybrid recall.  BM25 + entity overlap → RRF fusion.

Vault scoping is enforced by joining `vault_documents` — only memories whose
document is in this vault are considered.  user_id is also filtered to
prevent cross-tenant leakage."""

from sqlalchemy import text
from sqlalchemy.orm import Session


CANDIDATE_LIMIT = 40


def _rrf_fuse(*ranked_lists, k: int = 60) -> list[tuple[int, float]]:
    scores: dict[int, float] = {}
    for ranked in ranked_lists:
        for rank, mid in enumerate(ranked):
            scores[mid] = scores.get(mid, 0.0) + 1.0 / (k + rank + 1)
    return sorted(scores.items(), key=lambda x: -x[1])


def vault_recall(
    db: Session,
    user_id: int,
    vault_id: int,
    question: str,
    entities: list[str],
) -> list[dict]:
    bm25 = db.execute(text("""
        SELECT m.id, ts_rank_cd(m.fts, q) AS score
        FROM memories m
        JOIN vault_documents vd ON vd.document_id = m.document_id
                                 AND vd.vault_id = :vid,
             plainto_tsquery('english', :q) q
        WHERE m.user_id = :uid
          AND m.fts @@ q
        ORDER BY score DESC
        LIMIT :lim
    """), dict(q=question, uid=user_id, vid=vault_id, lim=CANDIDATE_LIMIT)).all()

    ents_param = [e.lower() for e in entities] if entities else [""]
    ent = db.execute(text("""
        SELECT m.id,
               (
                 SELECT count(*) FROM jsonb_array_elements_text(m.entities) e
                 WHERE lower(e) = ANY(:ents)
               ) AS score
        FROM memories m
        JOIN vault_documents vd ON vd.document_id = m.document_id
                                 AND vd.vault_id = :vid
        WHERE m.user_id = :uid
          AND m.entities ?| :ents
        ORDER BY score DESC NULLS LAST
        LIMIT :lim
    """), dict(ents=ents_param, uid=user_id, vid=vault_id, lim=CANDIDATE_LIMIT)).all()

    fused = _rrf_fuse([r.id for r in bm25], [r.id for r in ent])
    fused_ids = [mid for mid, _ in fused]
    if not fused_ids:
        return []

    # Re-verify vault membership here as defense in depth
    rows = db.execute(text("""
        SELECT m.id, m.document_id, m.text, m.summary, m.entities,
               m.page, m.source_meta,
               d.name AS filename
        FROM memories m
        JOIN documents d ON d.id = m.document_id
        JOIN vault_documents vd ON vd.document_id = m.document_id
                                 AND vd.vault_id = :vid
        WHERE m.id = ANY(:ids)
          AND m.user_id = :uid
    """), dict(ids=fused_ids, uid=user_id, vid=vault_id)).mappings().all()

    by_id = {r["id"]: dict(r) for r in rows}
    return [by_id[mid] | {"rrf_score": s} for mid, s in fused if mid in by_id]
