/** Minimal, dependency-free CSV parsing + building. Handles quoted fields,
 *  escaped quotes ("" inside a quoted field), commas and newlines in values. */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  // Strip a UTF-8 BOM if present.
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  // Last field / row (if the file doesn't end in a newline).
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop fully-empty rows.
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

/** Columns the product importer understands (header row, case-insensitive). */
export const PRODUCT_CSV_HEADERS = [
  "name",
  "category",
  "brand",
  "pack",
  "price",
  "cost",
  "stock",
  "min_stock",
] as const;

export function productTemplateCsv(): string {
  return buildCsv([
    [...PRODUCT_CSV_HEADERS],
    ["Shell Helix Ultra 5W-30", "Engine Oil", "Shell", "4L", "9500", "7200", "12", "3"],
    ["Mehran Oil Filter", "Oil Filter", "Suzuki", "", "650", "420", "40", "10"],
    ["Full Service", "Service", "", "", "1500", "0", "0", "0"],
  ]);
}
