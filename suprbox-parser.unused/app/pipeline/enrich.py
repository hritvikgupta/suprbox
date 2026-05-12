"""Batched Grok 4.3 enrichment for chunks: summary + entities per chunk."""

import json
from .llm import chat
from .chunker import TextChunk


SYSTEM = """You enrich document chunks for search indexing.
For each chunk return:
  - "summary": one short sentence (<= 20 words) describing it.
  - "entities": list of named entities present (people, companies, products,
                $ amounts, dates, project names).

Return strict JSON only:
{"chunks":[{"i":0,"summary":"...","entities":["..."]}, ...]}
No prose, no markdown."""


def _batch(chunks: list[TextChunk], size: int = 25):
    for i in range(0, len(chunks), size):
        yield chunks[i:i + size]


def enrich(chunks: list[TextChunk]) -> list[dict]:
    """Returns parallel list of {summary, entities}."""
    out: list[dict] = []
    for batch in _batch(chunks):
        payload = [{"i": i, "text": c.text[:1500]} for i, c in enumerate(batch)]
        raw = chat(SYSTEM, json.dumps(payload), max_tokens=4096, json_mode=True)
        try:
            parsed = json.loads(raw)
            by_i = {int(x["i"]): x for x in parsed.get("chunks", [])}
        except (json.JSONDecodeError, KeyError, TypeError):
            by_i = {}
        for i in range(len(batch)):
            x = by_i.get(i, {})
            out.append({
                "summary": str(x.get("summary", ""))[:300],
                "entities": [str(e) for e in x.get("entities", [])][:20],
            })
    return out


def extract_query_entities(question: str) -> dict:
    raw = chat(
        'Extract entities + keywords from the user question. '
        'Return strict JSON only: {"entities":["..."], "keywords":["..."]}',
        question,
        max_tokens=300,
        json_mode=True,
    )
    try:
        data = json.loads(raw)
        return {
            "entities": [str(e) for e in data.get("entities", [])],
            "keywords": [str(k) for k in data.get("keywords", [])],
        }
    except json.JSONDecodeError:
        return {"entities": [], "keywords": []}
