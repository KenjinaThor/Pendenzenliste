import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { docxToText, excelSerialToText, kindOf, xlsxToText } from './docText';

const zip = (files: Record<string, string>) =>
  zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));

describe('Dateiart', () => {
  it('erkennt Typen nach MIME-Typ oder Endung', () => {
    const k = (name: string, type = '') => kindOf({ name, type });
    expect(k('a.JPG', 'image/jpeg')).toBe('image');
    expect(k('brief.pdf')).toBe('pdf');
    expect(k('x.docx')).toBe('word');
    expect(k('x.xlsx')).toBe('excel');
    expect(k('x.csv')).toBe('text');
    expect(k('x.doc')).toBe('unsupported');
    expect(k('x.xls')).toBe('unsupported');
  });
});

describe('Word', () => {
  it('liest Absätze, Tabulatoren und Sonderzeichen', () => {
    const doc =
      '<w:document><w:body>' +
      '<w:p><w:r><w:t>Einladung &amp; Programm</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t xml:space="preserve">Datum: </w:t></w:r><w:r><w:t>12.11.2026</w:t></w:r><w:r><w:tab/></w:r><w:r><w:t>14:30 Uhr</w:t></w:r></w:p>' +
      '</w:body></w:document>';
    expect(docxToText(zip({ 'word/document.xml': doc }))).toBe(
      'Einladung & Programm\nDatum: 12.11.2026\t14:30 Uhr',
    );
  });
  it('meldet ungültige Dateien verständlich', () => {
    expect(() => docxToText(strToU8('kein zip'))).toThrow(/nicht geöffnet/);
    expect(() => docxToText(zip({ 'x.txt': 'a' }))).toThrow(/Word-Datei/);
  });
});

describe('Excel', () => {
  const files = {
    'xl/workbook.xml':
      '<workbook><sheets><sheet name="Termine" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/sharedStrings.xml':
      '<sst><si><t>Was</t></si><si><t>Datum</t></si><si><t>Zahnarzt</t></si></sst>',
    'xl/styles.xml':
      '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="2"/></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData>
      <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
      <row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" s="1"><v>46338.5625</v></c><c r="D2" s="2"><v>12.5</v></c></row>
    </sheetData></worksheet>`,
  };
  it('liest Blätter, Texte, Daten mit Uhrzeit und leere Spalten', () => {
    expect(xlsxToText(zip(files))).toBe(
      '## Termine\nWas\tDatum\nZahnarzt\t2026-11-12 13:30\t\t12.5',
    );
  });
  it('rechnet Excel-Seriennummern in Daten um', () => {
    expect(excelSerialToText(46338)).toBe('2026-11-12');
    expect(excelSerialToText(25569)).toBe('1970-01-01');
  });
});
