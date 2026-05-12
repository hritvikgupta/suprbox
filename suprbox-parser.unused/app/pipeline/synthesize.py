"""Grok 4.3 synthesis with [cite:<memory_id>] markers we parse out."""

import re
from .llm import chat


SYSTEM = """You answer questions strictly from the provided document excerpts.

Rules:
- Use ONLY information present in the excerpts. If absent, say "not found in the provided documents".
- Cite every factual claim with [cite:<memory_id>] right after the claim.
- When the answer spans multiple sources, group findings by document filename.
- Preserve numbers, names, and dates exactly. Never round.
- For table rows, reference rows by their identifying column."""


CITE_RE = re.compile(r"\[cite:(\d+)\]")


def synthesize(question: str, chunks: list[dict]) -> tuple[str, list[int]]:
    if not chunks:
        return "not found in the provided documents", []

    groups: dict[int, list[dict]] = {}
    for c in chunks:
        groups.setdefault(c["document_id"], []).append(c)

    parts: list[str] = []
    for doc_id, items in groups.items():
        filename = items[0]["filename"]
        parts.append(f"\n=== Document: {filename} (id={doc_id}) ===")
        for c in items:
            page = c.get("page")
            page_str = f" page={page}" if page else ""
            parts.append(f"[memory_id={c['id']}{page_str}]\n{c['text']}")
    context = "\n\n".join(parts)

    answer = chat(
        SYSTEM,
        f"{context}\n\nQuestion: {question}\n\nAnswer with [cite:<memory_id>] markers.",
        max_tokens=1500,
    )
    cited_ids = list({int(m.group(1)) for m in CITE_RE.finditer(answer)})
    return answer, cited_ids
