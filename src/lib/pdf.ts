// Minimaler PDF-Schreiber: eine A4-Seite (hochkant) mit einem JPEG-Bild, das um 90° gedreht
// (Titel am rechten Rand, wie beim Drucken) auf das Blatt gelegt wird. Keine Fremdbibliothek nötig.

const MM = 72 / 25.4;
export const PAGE_W = 210 * MM;
export const PAGE_H = 297 * MM;
export const MARGIN = 8 * MM;
/** Fläche für den Plan (quer): Breite × Höhe in Punkten */
export const PLAN_W = PAGE_H - 2 * MARGIN;
export const PLAN_H = PAGE_W - 2 * MARGIN;

const enc = new TextEncoder();

/** PDF mit einer A4-Hochformat-Seite; das Bild (quer) wird um 90° gedreht eingesetzt. */
export function jpegToRotatedA4Pdf(jpeg: Uint8Array, width: number, height: number): Uint8Array {
  const f = (n: number) => n.toFixed(2);
  // Bild-Breite läuft auf dem Blatt nach unten, Bild-Oberkante liegt rechts
  const content = `q 0 ${f(-PLAN_W)} ${f(PLAN_H)} 0 ${f(MARGIN)} ${f(MARGIN + PLAN_W)} cm /Im0 Do Q`;
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (b: Uint8Array | string) => {
    const bytes = typeof b === 'string' ? enc.encode(b) : b;
    chunks.push(bytes);
    size += bytes.length;
  };
  const obj = (n: number, body: string | (Uint8Array | string)[]) => {
    offsets[n] = size;
    push(`${n} 0 obj\n`);
    for (const part of Array.isArray(body) ? body : [body]) push(part);
    push('\nendobj\n');
  };

  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(PAGE_W)} ${f(PAGE_H)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  );
  obj(4, [
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  ]);
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = size;
  push(`xref\n0 6\n0000000000 65535 f \n`);
  for (let n = 1; n <= 5; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(size);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}
