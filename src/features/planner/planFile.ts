// Wochenplan als PDF-Datei (für Geräte, auf denen «Drucken» in der App nicht geht, z. B. iPhone/iPad-App
// auf dem Home-Bildschirm): Der Plan wird auf eine Zeichenfläche gemalt und als A4-PDF geteilt/gespeichert.
import { averageEffort, effortLevel } from '../../lib/effort';
import { addDays, formatTime, toDateInput } from '../../lib/dates';
import {
  blocksForDay,
  calendarTitle,
  dayKeyOf,
  formatMinutes,
  ghostOnDay,
  isoWeek,
  layoutBlocks,
  timeToMin,
  weekHeader,
  type Ghost,
  type WorkHours,
} from '../../lib/planner';
import { jpegToRotatedA4Pdf, PLAN_H, PLAN_W } from '../../lib/pdf';
import type { Task } from '../../lib/types';

const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const SCALE = 3;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export interface PlanData {
  days: Date[];
  tasks: Task[];
  ghosts: Ghost[];
  hours: WorkHours;
  range: { from: number; to: number };
  holidays: Map<string, string>;
}

function clipText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Text umbrechen und in der grössten passenden Schrift (5–9 pt) ins Rechteck zeichnen; nichts wird weggelassen, solange es passt. */
function drawFitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const wrap = (size: number) => {
    ctx.font = `700 ${size}px ${FONT}`;
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= w || !line) line = test;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  let size = 9;
  let lines = wrap(size);
  while (
    size > 5 &&
    (lines.length * size * 1.15 > h || lines.some((l) => ctx.measureText(l).width > w))
  ) {
    size -= 0.25;
    lines = wrap(size);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * 1.15));
  ctx.restore();
}

/** Zeichnet den Plan (quer, in Punkten) auf eine Zeichenfläche. */
export function drawPlan(canvas: HTMLCanvasElement, d: PlanData) {
  const ctx = canvas.getContext('2d')!;
  canvas.width = Math.round(PLAN_W * SCALE);
  canvas.height = Math.round(PLAN_H * SCALE);
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PLAN_W, PLAN_H);
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#000';
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText(weekHeader(d.days[0]), 0, 0);

  const top = 26;
  const bottom = PLAN_H - 14;
  const hourW = 31;
  const headH = 37;
  const colW = (PLAN_W - hourW) / 7;
  const gridTop = top + headH;
  const gridH = bottom - gridTop;
  const total = (d.range.to - d.range.from) * 60;
  const y = (min: number) => gridTop + ((min - d.range.from * 60) / total) * gridH;
  const anyHours = Object.keys(d.hours).length > 0;

  d.days.forEach((day, i) => {
    const x = hourW + i * colW;
    const wh = d.hours[dayKeyOf(day)];
    // ausserhalb der Produktivzeit grau
    ctx.fillStyle = '#e5e7eb';
    if (wh) {
      ctx.fillRect(x, gridTop, colW, y(timeToMin(wh.from)!) - gridTop);
      ctx.fillRect(x, y(timeToMin(wh.to)!), colW, bottom - y(timeToMin(wh.to)!));
    } else if (anyHours) ctx.fillRect(x, gridTop, colW, gridH);
  });

  // Linien: halbe Stunden fein, volle Stunden kräftig
  for (let h = d.range.from; h < d.range.to; h++) {
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    ctx.moveTo(hourW, y(h * 60 + 30));
    ctx.lineTo(PLAN_W, y(h * 60 + 30));
    ctx.stroke();
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(hourW, y(h * 60));
    ctx.lineTo(PLAN_W, y(h * 60));
    ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.font = `8px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillText(`${String(h).padStart(2, '0')}:00`, hourW - 3, y(h * 60));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }

  d.days.forEach((day, i) => {
    const x = hourW + i * colW;
    const key = toDateInput(day);
    const wh = d.hours[dayKeyOf(day)];
    const blocks = blocksForDay(d.tasks, day);
    const open = blocks.filter((b) => b.task.status !== 'done');
    const minutes = open.reduce((a, b) => a + (b.end - b.start), 0);
    const avg = effortLevel(
      Math.round(
        averageEffort(open.map((b) => ({ effort: b.task.effort, minutes: b.end - b.start }))) ?? 0,
      ),
    );
    const holiday = d.holidays.get(key);

    // Tageskopf
    ctx.fillStyle = '#000';
    ctx.font = `700 9px ${FONT}`;
    clipText(
      ctx,
      `${DAYS[i]} ${day.getDate()}.${day.getMonth() + 1}.`,
      x + 3,
      top + 4,
      colW - 6,
      11,
    );
    ctx.fillStyle = '#333';
    ctx.font = `8px ${FONT}`;
    const second =
      holiday ??
      (minutes > 0 ? `${formatMinutes(minutes)}${avg ? ` · Belastung ${avg.value}` : ''}` : '');
    clipText(ctx, second, x + 3, top + 14, colW - 6, 10);
    if (wh) clipText(ctx, `Produktiv ${wh.from}–${wh.to}`, x + 3, top + 24, colW - 6, 10);

    // Wartezeiten
    for (const g of d.ghosts) {
      const part = ghostOnDay(g, day);
      if (!part) continue;
      const gy = y(part.start);
      const gh = y(part.end) - gy;
      ctx.fillStyle = '#e0e7ff';
      ctx.fillRect(x + 2, gy, colW - 4, gh);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, gy, colW - 4, gh);
      ctx.clip();
      ctx.strokeStyle = '#a5b4fc';
      ctx.lineWidth = 0.8;
      for (let k = -gh; k < colW; k += 5) {
        ctx.beginPath();
        ctx.moveTo(x + 2 + k, gy + gh);
        ctx.lineTo(x + 2 + k + gh, gy);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#4338ca';
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(x + 2, gy, colW - 4, gh);
      ctx.setLineDash([]);
      ctx.fillStyle = '#1e1b4b';
      ctx.font = `7px ${FONT}`;
      clipText(ctx, `Wartezeit ${g.title}`, x + 4, gy + 2, colW - 8, Math.max(8, gh - 2));
    }

    // Termine
    const layout = layoutBlocks(blocks);
    for (const b of blocks) {
      const pos = layout.get(b.task.id)!;
      const level = effortLevel(b.task.effort);
      const bw = colW / pos.cols;
      const bx = x + pos.col * bw;
      const by = y(b.start);
      const bh = Math.max(9, y(b.end) - by);
      ctx.fillStyle = level?.bg ?? '#e0e7ff';
      ctx.fillRect(bx + 0.5, by, bw - 1, bh);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(bx + 0.5, by, bw - 1, bh);
      ctx.fillStyle = level?.fg ?? '#000';
      const time = formatTime(new Date(b.task.due_at!));
      drawFitted(ctx, `${time} ${calendarTitle(b.task)}`, bx + 2, by + 1.5, bw - 4, bh - 2);
    }
  });

  // Rahmen und Spaltentrennung
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(0, top, PLAN_W, bottom - top);
  ctx.beginPath();
  ctx.moveTo(0, gridTop);
  ctx.lineTo(PLAN_W, gridTop);
  ctx.stroke();
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 7; i++) {
    ctx.beginPath();
    ctx.moveTo(hourW + i * colW, top);
    ctx.lineTo(hourW + i * colW, bottom);
    ctx.stroke();
  }

  ctx.fillStyle = '#333';
  ctx.font = `7px ${FONT}`;
  ctx.textBaseline = 'top';
  ctx.fillText(
    `Belastung: 1 grün (sehr leicht) · 2 gelb · 3 orange · 4 rot · 5 tiefviolett (extrem) · schraffiert = Wartezeit · grau = ausserhalb der Produktivzeit · feine Linie = halbe Stunde · gedruckt am ${addDays(new Date(), 0).toLocaleDateString('de-CH')}`,
    0,
    bottom + 4,
  );
}

/** Plan als PDF-Bytes (A4 hochkant, Plan quer) */
export async function planToPdf(d: PlanData): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  drawPlan(canvas, d);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
  if (!blob) throw new Error('Der Plan konnte nicht erstellt werden.');
  return jpegToRotatedA4Pdf(new Uint8Array(await blob.arrayBuffer()), canvas.width, canvas.height);
}

/** PDF teilen (iPhone/iPad: «Drucken» im Teilen-Menü) oder herunterladen. */
export async function sharePlanPdf(d: PlanData): Promise<void> {
  const bytes = await planToPdf(d);
  const { week, year } = isoWeek(d.days[0]);
  const name = `Wochenplan-KW${week}-${year}.pdf`;
  const file = new File([bytes as BlobPart], name, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: weekHeader(d.days[0]) });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') throw e; // Abbrechen ist kein Fehler
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** App läuft als «Home-Bildschirm-App» (iPhone/iPad): dort tut window.print() nichts. */
export function isStandaloneApp(): boolean {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}
