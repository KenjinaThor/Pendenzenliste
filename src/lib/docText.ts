// Text aus Word-, Excel- und Textdateien lesen (direkt im Gerät, ohne Fremdserver).
// .docx und .xlsx sind ZIP-Dateien mit XML; wir lesen daraus nur den Text.
import { strFromU8, unzipSync } from 'fflate';

export type DocKind = 'image' | 'pdf' | 'word' | 'excel' | 'text' | 'unsupported';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TEXT_CHARS = 60_000;

/** Art der Datei nach Typ oder Endung */
export function kindOf(file: { name: string; type: string }): DocKind {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (name.endsWith('.docx') || type.includes('wordprocessingml')) return 'word';
  if (name.endsWith('.xlsx') || type.includes('spreadsheetml')) return 'excel';
  if (/\.(txt|csv|md)$/.test(name) || type === 'text/plain' || type === 'text/csv') return 'text';
  return 'unsupported';
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function entry(files: Record<string, Uint8Array>, path: string): string | null {
  const f = files[path];
  return f ? strFromU8(f) : null;
}

function unzip(bytes: Uint8Array): Record<string, Uint8Array> {
  try {
    return unzipSync(bytes);
  } catch {
    throw new Error('Die Datei konnte nicht geöffnet werden (beschädigt oder passwortgeschützt).');
  }
}

/** Inhalt von «<w:t>»-Texten, Absätze als Zeilen */
export function docxToText(bytes: Uint8Array): string {
  const files = unzip(bytes);
  const xml = entry(files, 'word/document.xml');
  if (xml === null) throw new Error('Das ist keine gültige Word-Datei (.docx).');
  const parts = [xml];
  for (const path of Object.keys(files).sort())
    if (/^word\/(header|footer)\d*\.xml$/.test(path)) parts.push(strFromU8(files[path]));
  const text = parts
    .map((x) =>
      decode(
        x
          .replace(/<w:tab\b[^>]*\/>/g, '\t')
          .replace(/<w:(br|cr)\b[^>]*\/>/g, '\n')
          .replace(/<\/w:p>/g, '\n')
          .replace(/<[^>]+>/g, ''),
      ),
    )
    .join('\n');
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

// ---------------------------------------------------------------- Excel
const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);

function isDateFormat(code: string): boolean {
  const c = code
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .toLowerCase();
  return /[dmyhs]/.test(c) && !/^general$/.test(c);
}

/** Excel-Seriennummer → «YYYY-MM-DD» (mit Uhrzeit «YYYY-MM-DD HH:MM», wenn vorhanden) */
export function excelSerialToText(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400 * 1000);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return String(serial);
  const iso = d.toISOString();
  const time = iso.slice(11, 16);
  return time === '00:00' ? iso.slice(0, 10) : `${iso.slice(0, 10)} ${time}`;
}

function attr(tag: string, name: string): string | null {
  const m = new RegExp(`${name}="([^"]*)"`).exec(tag);
  return m ? decode(m[1]) : null;
}

function sharedStrings(files: Record<string, Uint8Array>): string[] {
  const xml = entry(files, 'xl/sharedStrings.xml');
  if (!xml) return [];
  return [...xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) =>
    decode([...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')),
  );
}

function dateStyles(files: Record<string, Uint8Array>): Set<number> {
  const xml = entry(files, 'xl/styles.xml');
  const out = new Set<number>();
  if (!xml) return out;
  const custom = new Map<number, string>();
  for (const m of xml.matchAll(/<numFmt\b[^>]*\/?>/g)) {
    const id = attr(m[0], 'numFmtId');
    const code = attr(m[0], 'formatCode');
    if (id && code) custom.set(Number(id), code);
  }
  const cellXfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml)?.[1] ?? '';
  [...cellXfs.matchAll(/<xf\b[^>]*>/g)].forEach((m, index) => {
    const id = Number(attr(m[0], 'numFmtId') ?? 0);
    if (BUILTIN_DATE_FORMATS.has(id) || (custom.has(id) && isDateFormat(custom.get(id)!)))
      out.add(index);
  });
  return out;
}

function sheetList(files: Record<string, Uint8Array>): { name: string; path: string }[] {
  const wb = entry(files, 'xl/workbook.xml');
  const rels = entry(files, 'xl/_rels/workbook.xml.rels') ?? '';
  if (wb === null) return [];
  const targets = new Map<string, string>();
  for (const m of rels.matchAll(/<Relationship\b[^>]*\/?>/g)) {
    const id = attr(m[0], 'Id');
    const target = attr(m[0], 'Target');
    if (id && target)
      targets.set(
        id,
        target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`,
      );
  }
  const sheets: { name: string; path: string }[] = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*\/?>/g)) {
    const name = attr(m[0], 'name') ?? 'Tabelle';
    const rid = attr(m[0], 'r:id');
    const path = rid ? targets.get(rid) : undefined;
    if (path && files[path]) sheets.push({ name, path });
  }
  return sheets;
}

const colIndex = (ref: string) =>
  [...ref.replace(/\d+/g, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/** Alle Blätter als Text: pro Zeile die Zellen durch Tabulatoren getrennt, Daten als YYYY-MM-DD */
export function xlsxToText(bytes: Uint8Array): string {
  const files = unzip(bytes);
  const sheets = sheetList(files);
  if (sheets.length === 0) throw new Error('Das ist keine gültige Excel-Datei (.xlsx).');
  const strings = sharedStrings(files);
  const dates = dateStyles(files);
  const out: string[] = [];
  for (const sheet of sheets) {
    out.push(`## ${sheet.name}`);
    const xml = strFromU8(files[sheet.path]);
    for (const row of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells: string[] = [];
      for (const c of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = attr(c[1], 'r');
        const type = attr(c[1], 't');
        const style = Number(attr(c[1], 's') ?? 0);
        const body = c[2] ?? '';
        const raw = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        let value = '';
        if (type === 's' && raw !== undefined) value = strings[Number(raw)] ?? '';
        else if (type === 'inlineStr')
          value = decode(
            [...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(''),
          );
        else if (type === 'b') value = raw === '1' ? 'ja' : 'nein';
        else if (raw !== undefined) {
          const n = Number(raw);
          value =
            type === 'str' || type === 'e'
              ? decode(raw)
              : dates.has(style) && Number.isFinite(n)
                ? excelSerialToText(n)
                : decode(raw);
        }
        if (value === '') continue;
        const i = ref ? colIndex(ref) : cells.length;
        while (cells.length < i) cells.push('');
        cells[i] = value.replace(/[\t\r\n]+/g, ' ');
      }
      if (cells.some((x) => x !== '')) out.push(cells.join('\t'));
    }
  }
  return out.join('\n');
}

/** Text einer Datei (Word, Excel, Text); begrenzt auf MAX_TEXT_CHARS. */
export async function extractDocumentText(file: File): Promise<string> {
  const kind = kindOf(file);
  if (file.size > MAX_FILE_BYTES) throw new Error('Die Datei ist zu gross (höchstens 10 MB).');
  let text: string;
  if (kind === 'text') text = await file.text();
  else if (kind === 'word') text = docxToText(new Uint8Array(await file.arrayBuffer()));
  else if (kind === 'excel') text = xlsxToText(new Uint8Array(await file.arrayBuffer()));
  else throw new Error('Dieser Dateityp wird nicht unterstützt.');
  return text.slice(0, MAX_TEXT_CHARS);
}

/** Datei als Base64 (für PDF) */
export async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
