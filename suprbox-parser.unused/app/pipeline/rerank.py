"""Rerank via OpenRouter (cohere/rerank-4-pro).

OpenRouter exposes a Cohere-compatible /rerank endpoint.  If that ever 404s
in your account, set COHERE_API_KEY in .env and we fall back to calling
Cohere directly with the same model id."""

import httpx
from ..config import settings


_orouter = httpx.Client(
    base_url=settings.openrouter_base_url,
    headers={
        "Authorization": f"Bearer {settings.openrouter_api_key}",
        "HTTP-Referer": "https://app.suprbox.com",
        "X-Title": "Suprbox Parser",
    },
    timeout=30.0,
)

_cohere_direct = httpx.Client(
    base_url="https://api.cohere.com/v2",
    headers={"Authorization": f"Bearer {settings.cohere_api_key}"} if settings.cohere_api_key else {},
    timeout=30.0,
)


def _via_openrouter(query: str, docs: list[str], top_n: int) -> list[dict]:
    r = _orouter.post("/rerank", json={
        "model": settings.rerank_model,
        "query": query,
        "documents": docs,
        "top_n": top_n,
    })
    r.raise_for_status()
    return r.json()["results"]


def _via_cohere_direct(query: str, docs: list[str], top_n: int) -> list[dict]:
    # strip the "cohere/" prefix when calling Cohere directly
    model = settings.rerank_model.split("/", 1)[-1]
    r = _cohere_direct.post("/rerank", json={
        "model": model,
        "query": query,
        "documents": docs,
        "top_n": top_n,
    })
    r.raise_for_status()
    return r.json()["results"]


def rerank(question: str, candidates: list[dict], top_n: int = 8) -> list[dict]:
    if not candidates:
        return []
    docs = [c["text"] for c in candidates]
    top_n = min(top_n, len(docs))

    try:
        results = _via_openrouter(question, docs, top_n)
    except httpx.HTTPStatusError:
        if not settings.cohere_api_key:
            raise
        results = _via_cohere_direct(question, docs, top_n)

    out: list[dict] = []
    for r in results:
        c = dict(candidates[r["index"]])
        c["rerank_score"] = float(r["relevance_score"])
        out.append(c)
    return out
