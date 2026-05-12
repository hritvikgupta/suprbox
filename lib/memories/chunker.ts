/**
 * Paragraph-aware text chunker.  Uses character length as a token proxy
 * (~4 chars / token).  Splits on blank lines first, then sentences if a
 * paragraph overflows.  Each chunk carries its char offset so we can map
 * back to page numbers via document_index.pageOffsets.
 */

export type TextChunk = {
  text: string;
  start: number;
  end: number;
};

const TARGET_CHARS = 2000;   // ~500 tokens
const OVERLAP_CHARS = 200;

function splitSentences(s: string): string[] {
  return s
    .split(/(?<=[.!?])\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

export function chunkText(raw: string): TextChunk[] {
  if (!raw) return [];

  const paragraphs: Array<{ start: number; text: string }> = [];
  let cursor = 0;
  for (const p of raw.split(/\n\s*\n/)) {
    const start = raw.indexOf(p, cursor);
    paragraphs.push({ start: start < 0 ? cursor : start, text: p.trim() });
    cursor = (start < 0 ? cursor : start) + p.length;
  }

  const chunks: TextChunk[] = [];
  let buf: Array<{ start: number; text: string }> = [];
  let bufLen = 0;

  const flush = () => {
    if (buf.length === 0) return;
    const start = buf[0].start;
    const combined = buf.map((b) => b.text).join('\n\n');
    chunks.push({ text: combined, start, end: start + combined.length });
    if (OVERLAP_CHARS > 0 && bufLen > OVERLAP_CHARS) {
      const tail = combined.slice(-OVERLAP_CHARS);
      buf = [{ start: start + combined.length - tail.length, text: tail }];
      bufLen = tail.length;
    } else {
      buf = [];
      bufLen = 0;
    }
  };

  for (const para of paragraphs) {
    if (!para.text) continue;
    if (para.text.length > TARGET_CHARS) {
      let offset = para.start;
      let sentBuf: string[] = [];
      let sentBufLen = 0;
      for (const sent of splitSentences(para.text)) {
        if (sentBufLen + sent.length > TARGET_CHARS && sentBuf.length > 0) {
          const t = sentBuf.join(' ');
          chunks.push({ text: t, start: offset, end: offset + t.length });
          offset += t.length + 1;
          sentBuf = [];
          sentBufLen = 0;
        }
        sentBuf.push(sent);
        sentBufLen += sent.length + 1;
      }
      if (sentBuf.length > 0) {
        const t = sentBuf.join(' ');
        chunks.push({ text: t, start: offset, end: offset + t.length });
      }
      continue;
    }

    if (bufLen + para.text.length > TARGET_CHARS) flush();
    buf.push(para);
    bufLen += para.text.length + 2;
  }
  flush();
  return chunks;
}

export function pageForOffset(
  offset: number,
  pageOffsets: Array<[number, number]>,
): number | null {
  for (let i = 0; i < pageOffsets.length; i++) {
    const [s, e] = pageOffsets[i];
    if (s <= offset && offset < e) return i + 1;
  }
  return null;
}
