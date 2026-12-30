// Termine per KI aus einem Foto lesen (Edge Function «scan-document», siehe supabase/functions).
import { supabase } from './supabase';
import { toDateInput } from './dates';
import { fileToBase64, kindOf } from './docText';
import { toJpegBase64 } from './ocr';
import type { FoundAppointment } from './docScan';

export class ScanAiError extends Error {
  constructor(
    message: string,
    readonly code: 'not_configured' | 'rate_limit' | 'offline' | 'failed' | 'declined',
  ) {
    super(message);
  }
}

/** PDF-Dateien über ca. 4,5 MB nimmt die KI-Funktion nicht an. */
const MAX_PDF_BYTES = 4_500_000;

/** Foto, PDF oder (bereits gelesener) Text einer Word-/Excel-Datei per KI auswerten. */
export async function scanWithAi(
  file: File,
  instruction = '',
  text?: string,
): Promise<FoundAppointment[]> {
  if (!navigator.onLine) throw new ScanAiError('Keine Internetverbindung', 'offline');
  const kind = kindOf(file);
  let payload: { image: string; mime: string } | { text: string };
  if (text !== undefined) payload = { text };
  else if (kind === 'pdf') {
    if (file.size > MAX_PDF_BYTES)
      throw new ScanAiError('Das PDF ist zu gross (höchstens 4,5 MB).', 'failed');
    payload = { image: await fileToBase64(file), mime: 'application/pdf' };
  } else payload = { image: await toJpegBase64(file), mime: 'image/jpeg' };
  const { data, error } = await supabase.functions.invoke<{
    appointments: { title: string; date: string; time: string | null; note: string }[];
  }>('scan-document', {
    body: {
      ...payload,
      today: toDateInput(new Date()),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...(instruction.trim() ? { instruction: instruction.trim().slice(0, 500) } : {}),
    },
  });
  if (error) {
    let code: ScanAiError['code'] = 'failed';
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      const body = (await ctx.json().catch(() => null)) as { code?: string } | null;
      if (body?.code === 'not_configured') code = 'not_configured';
      else if (body?.code === 'rate_limit') code = 'rate_limit';
    }
    // 404: Funktion noch nicht veröffentlicht
    if (ctx?.status === 404) code = 'not_configured';
    throw new ScanAiError(error.message, code);
  }
  return (data?.appointments ?? []).map((a) => ({
    date: a.date,
    time: a.time,
    title: a.title,
    snippet: a.note,
  }));
}
