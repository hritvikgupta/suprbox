import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { PDFParse } from 'pdf-parse';

export type ExtractResult = {
  text: string;
  pageOffsets: Array<[number, number]>;
  supported: boolean;
};

const PAGE_BREAK_LENGTH = 3000;

function chunkPages(text: string): Array<[number, number]> {
  if (text.length === 0) return [[0, 0]];
  const pages: Array<[number, number]> = [];
  let cursor = 0;
  while (cursor < text.length) {
    const end = Math.min(cursor + PAGE_BREAK_LENGTH, text.length);
    pages.push([cursor, end]);
    cursor = end;
  }
  return pages;
}

function isText(mimeType: string, filename: string): boolean {
  const lower = mimeType.toLowerCase();
  if (
    lower.startsWith('text/') ||
    lower === 'application/json' ||
    lower === 'application/x-ndjson' ||
    lower === 'application/xml' ||
    lower === 'application/yaml'
  ) {
    return true;
  }
  return /\.(txt|md|markdown|json|csv|tsv|log|yml|yaml|xml|html?|ini|conf)$/i.test(filename);
}

function isPdf(mimeType: string, filename: string): boolean {
  return mimeType.toLowerCase() === 'application/pdf' || /\.pdf$/i.test(filename);
}

function isDocx(mimeType: string, filename: string): boolean {
  const lower = mimeType.toLowerCase();
  return (
    lower === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lower === 'application/msword' ||
    /\.docx?$/i.test(filename)
  );
}

function isXlsx(mimeType: string, filename: string): boolean {
  const lower = mimeType.toLowerCase();
  return (
    lower === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    lower === 'application/vnd.ms-excel' ||
    /\.xlsx?$/i.test(filename)
  );
}

async function extractPdf(buffer: Buffer): Promise<ExtractResult> {
  try {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const result = await parser.getText({ parsePageInfo: true });
    const pages = result.pages ?? [];
    const parts: string[] = [];
    const pageOffsets: Array<[number, number]> = [];
    let cursor = 0;
    if (pages.length > 0) {
      for (const page of pages) {
        const pageText = (page as { text?: string }).text ?? '';
        parts.push(pageText);
        pageOffsets.push([cursor, cursor + pageText.length]);
        cursor += pageText.length + 1;
      }
      const text = parts.join('\n');
      return { text, pageOffsets, supported: true };
    }
    const text = result.text ?? '';
    return { text, pageOffsets: chunkPages(text), supported: true };
  } catch {
    return { text: '', pageOffsets: [], supported: false };
  }
}

async function extractDocx(buffer: Buffer): Promise<ExtractResult> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value ?? '';
    return { text, pageOffsets: chunkPages(text), supported: true };
  } catch {
    return { text: '', pageOffsets: [], supported: false };
  }
}

async function extractXlsx(buffer: Buffer): Promise<ExtractResult> {
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const parts: string[] = [];
    const pageOffsets: Array<[number, number]> = [];
    let cursor = 0;
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(sheet);
      const block = `# Sheet: ${sheetName}\n${csv}`;
      parts.push(block);
      pageOffsets.push([cursor, cursor + block.length]);
      cursor += block.length + 1;
    }
    return { text: parts.join('\n'), pageOffsets, supported: true };
  } catch {
    return { text: '', pageOffsets: [], supported: false };
  }
}

export async function extractText(buffer: Buffer, mimeType: string, filename: string): Promise<ExtractResult> {
  if (isPdf(mimeType, filename)) return extractPdf(buffer);
  if (isDocx(mimeType, filename)) return extractDocx(buffer);
  if (isXlsx(mimeType, filename)) return extractXlsx(buffer);

  if (isText(mimeType, filename)) {
    const text = buffer.toString('utf-8');
    return { text, pageOffsets: chunkPages(text), supported: true };
  }

  return { text: '', pageOffsets: [], supported: false };
}

export function sliceByPages(text: string, pageOffsets: Array<[number, number]>, maxPages: number): string {
  if (pageOffsets.length === 0) return text;
  const pages = pageOffsets.slice(0, Math.max(1, maxPages));
  const start = pages[0][0];
  const end = pages[pages.length - 1][1];
  return text.slice(start, end);
}
