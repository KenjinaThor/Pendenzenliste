import { describe, expect, it } from 'vitest';
import { jpegToRotatedA4Pdf } from './pdf';

describe('PDF-Schreiber', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = jpegToRotatedA4Pdf(jpeg, 100, 70);
  const text = new TextDecoder('latin1').decode(pdf);

  it('erzeugt eine A4-Hochformat-Seite mit dem Bild', () => {
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('/Width 100 /Height 70');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });
  it('hat eine gültige Verweistabelle (xref zeigt auf die Objekte)', () => {
    const start = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(start, start + 4)).toBe('xref');
    const entries = [...text.slice(start).matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
    expect(entries).toHaveLength(5);
    entries.forEach((off, i) => expect(text.slice(off, off + 7)).toBe(`${i + 1} 0 obj`));
  });
  it('dreht das Bild um 90° (Breite läuft nach unten)', () => {
    expect(text).toMatch(/q 0 -796\.\d+ 54\d\.\d+ 0 22\.\d+ 819\.\d+ cm \/Im0 Do Q/);
  });
});
