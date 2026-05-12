/**
 * Generates two test files for the vault-query demo:
 *   test-files/acme_cap_table.xlsx   - cap table with 5 investors across two rounds
 *   test-files/acme_term_sheet.pdf   - 1-page term sheet mentioning Sequoia as lead
 *
 * Run with:  node scripts/make-test-files.mjs
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';

const outDir = path.resolve('test-files');
await fs.mkdir(outDir, { recursive: true });

// ─── Excel cap table ─────────────────────────────────────────────────
const seriesA = [
  ['Investor', 'Round', 'Investment Amount', 'Shares', 'Equity %', 'Closing Date'],
  ['Sequoia Capital', 'Series A', '$4,000,000', '400,000', '12.0%', '2025-03-14'],
  ['Andreessen Horowitz', 'Series A', '$2,000,000', '200,000', '6.0%',  '2025-03-14'],
  ['Index Ventures', 'Series A', '$1,500,000', '150,000', '4.5%',  '2025-03-14'],
];
const seed = [
  ['Investor', 'Round', 'Investment Amount', 'Shares', 'Equity %', 'Closing Date'],
  ['Y Combinator',  'Seed', '$500,000', '50,000',  '1.5%', '2024-08-01'],
  ['Naval Ravikant','Seed', '$250,000', '25,000',  '0.75%','2024-08-01'],
  ['SV Angel',      'Seed', '$250,000', '25,000',  '0.75%','2024-08-01'],
];
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(seriesA), 'Series A');
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(seed),    'Seed');
const xlsxPath = path.join(outDir, 'acme_cap_table.xlsx');
XLSX.writeFile(wb, xlsxPath);

// ─── Hand-crafted minimal PDF term sheet ────────────────────────────
// PDFs are text + a binary xref table.  We build the body first, then
// compute byte offsets per object for the xref.
function escapePdfText(s) {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
const lines = [
  'ACME ROBOTICS, INC.',
  'Series A Preferred Stock Term Sheet',
  'Dated: March 14, 2025',
  '',
  '1. ISSUER          Acme Robotics, Inc., a Delaware corporation.',
  '',
  '2. SECURITY        Series A Preferred Stock.',
  '',
  '3. AMOUNT          $7,500,000 total round.',
  '',
  '4. INVESTORS',
  '   Lead Investor:  Sequoia Capital  ($4,000,000, 12.0% equity)',
  '   Co-Investors:   Andreessen Horowitz  ($2,000,000, 6.0%)',
  '                   Index Ventures       ($1,500,000, 4.5%)',
  '',
  '5. PRE-MONEY       $26.0M.',
  '',
  '6. BOARD           Five seats: 2 founders, 2 Series A directors',
  '                   (Sequoia + a16z appoint one each), 1 independent.',
  '',
  '7. CLOSING         On or before April 30, 2025.',
  '',
  '8. CONFIDENTIAL    This term sheet is non-binding and confidential.',
];
// Build the content stream — each line at 14pt, line height 18pt, page top=750
const stream = [
  'BT',
  '/F1 12 Tf',
  '50 760 Td',
  '14 TL',
  ...lines.flatMap((l) => [`(${escapePdfText(l)}) Tj`, 'T*']),
  'ET',
].join('\n');

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
  `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
];

let buf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
const offsets = [0]; // 1-based: index 0 is the freed object
for (let i = 0; i < objects.length; i++) {
  offsets.push(Buffer.byteLength(buf, 'binary'));
  buf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
}
const xrefStart = Buffer.byteLength(buf, 'binary');
buf += `xref\n0 ${objects.length + 1}\n`;
buf += '0000000000 65535 f \n';
for (let i = 1; i <= objects.length; i++) {
  buf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
}
buf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
buf += `startxref\n${xrefStart}\n%%EOF`;

const pdfPath = path.join(outDir, 'acme_term_sheet.pdf');
await fs.writeFile(pdfPath, Buffer.from(buf, 'binary'));

console.log('Wrote:');
console.log(`  ${xlsxPath}`);
console.log(`  ${pdfPath}`);
