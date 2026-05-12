type Column = { id: string; name: string };
type Row = Record<string, string>;

function uid(seed: number) {
  return `c${seed}_${Math.random().toString(36).slice(2, 7)}`;
}

export function parseCSV(text: string): { columns: Column[]; rows: Row[] } {
  if (!text.trim()) {
    return {
      columns: [
        { id: uid(0), name: 'Column 1' },
        { id: uid(1), name: 'Column 2' },
      ],
      rows: [{}],
    };
  }
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      record.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  if (records.length === 0) {
    return { columns: [{ id: uid(0), name: 'Column 1' }], rows: [{}] };
  }
  const header = records[0];
  const columns: Column[] = header.map((h, idx) => ({ id: uid(idx), name: h || `Column ${idx + 1}` }));
  const rows: Row[] = records.slice(1).map((rec) => {
    const row: Row = {};
    columns.forEach((col, idx) => {
      row[col.id] = rec[idx] ?? '';
    });
    return row;
  });
  return { columns, rows: rows.length ? rows : [{}] };
}
