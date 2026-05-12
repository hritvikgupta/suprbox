"""Simple paragraph-aware chunker.  Uses character length as a token proxy
(~4 chars/token).  Splits on blank lines first, then sentences if a paragraph
is too long.  Each chunk carries its 0-based char offset for page mapping."""

import re
from dataclasses import dataclass


TARGET_CHARS = 2000   # ~500 tokens
OVERLAP_CHARS = 200


@dataclass
class TextChunk:
    text: str
    start: int          # char offset in the original document
    end: int


_SENT_RE = re.compile(r"(?<=[.!?])\s+")


def _split_sentences(s: str) -> list[str]:
    return [p for p in _SENT_RE.split(s) if p.strip()]


def chunk_text(raw: str) -> list[TextChunk]:
    if not raw:
        return []

    # paragraph splits
    paragraphs: list[tuple[int, str]] = []
    cursor = 0
    for para in re.split(r"\n\s*\n", raw):
        start = raw.find(para, cursor)
        if start < 0:
            start = cursor
        paragraphs.append((start, para.strip()))
        cursor = start + len(para)

    chunks: list[TextChunk] = []
    buf: list[tuple[int, str]] = []      # (start_offset, text)
    buf_len = 0

    def flush() -> None:
        nonlocal buf, buf_len
        if not buf:
            return
        start = buf[0][0]
        combined = "\n\n".join(t for _, t in buf)
        chunks.append(TextChunk(text=combined, start=start, end=start + len(combined)))
        # overlap
        if OVERLAP_CHARS > 0 and buf_len > OVERLAP_CHARS:
            tail = combined[-OVERLAP_CHARS:]
            buf = [(start + len(combined) - len(tail), tail)]
            buf_len = len(tail)
        else:
            buf = []
            buf_len = 0

    for start, para in paragraphs:
        if not para:
            continue
        if len(para) > TARGET_CHARS:
            # paragraph itself too large — split by sentence
            offset = start
            sent_buf: list[str] = []
            sent_buf_len = 0
            for sent in _split_sentences(para):
                if sent_buf_len + len(sent) > TARGET_CHARS and sent_buf:
                    s_start = offset
                    s_text = " ".join(sent_buf)
                    chunks.append(TextChunk(text=s_text, start=s_start, end=s_start + len(s_text)))
                    offset += len(s_text) + 1
                    sent_buf = []
                    sent_buf_len = 0
                sent_buf.append(sent)
                sent_buf_len += len(sent) + 1
            if sent_buf:
                s_text = " ".join(sent_buf)
                chunks.append(TextChunk(text=s_text, start=offset, end=offset + len(s_text)))
            continue

        if buf_len + len(para) > TARGET_CHARS:
            flush()
        buf.append((start, para))
        buf_len += len(para) + 2

    flush()
    return chunks


def page_for_offset(offset: int, page_offsets: list[tuple[int, int]]) -> int | None:
    """page_offsets is a list of [start,end] char ranges per page (1-based page no)."""
    for i, (s, e) in enumerate(page_offsets, start=1):
        if s <= offset < e:
            return i
    return None
