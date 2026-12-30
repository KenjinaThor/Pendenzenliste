import { createPortal } from 'react-dom';
import { averageEffort, effortLevel } from '../../lib/effort';
import { addDays, formatTime, toDateInput } from '../../lib/dates';
import {
  blocksForDay,
  calendarTitle,
  fitFontPt,
  dayKeyOf,
  formatMinutes,
  ghostOnDay,
  layoutBlocks,
  timeToMin,
  weekHeader,
  type Ghost,
  type WorkHours,
} from '../../lib/planner';
import type { Task } from '../../lib/types';

// ungefähre Grösse der Plan-Fläche beim Drucken (Punkte): Spaltenbreite und Höhe des Stundenrasters
const COL_PT = ((281 - 11) / 7) * (72 / 25.4);
const GRID_PT = (194 - 8 - 13 - 7) * (72 / 25.4);
const SHORT = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

/**
 * Druckansicht: Auf dem Bildschirm unsichtbar. Beim Drucken (A4 hochkant) wird die Seite um 90° gedreht,
 * sodass der Wochenplan quer lesbar auf dem Hochformat-Blatt steht (siehe «print-sheet» in index.css).
 */
export function PrintWeek({
  days,
  tasks,
  ghosts,
  hours,
  range,
  holidays,
}: {
  days: Date[];
  tasks: Task[];
  ghosts: Ghost[];
  hours: WorkHours;
  range: { from: number; to: number };
  holidays: Map<string, string>;
}) {
  const total = (range.to - range.from) * 60;
  const pct = (min: number) => `${((min - range.from * 60) / total) * 100}%`;
  const rows = Array.from({ length: range.to - range.from }, (_, i) => range.from + i);

  return createPortal(
    <div className="print-root" aria-hidden>
      <div className="print-sheet">
        <h1 className="print-title">{weekHeader(days[0])}</h1>
        <div className="print-grid">
          <div className="print-corner" />
          {days.map((d, i) => {
            const key = toDateInput(d);
            const blocks = blocksForDay(tasks, d).filter((b) => b.task.status !== 'done');
            const minutes = blocks.reduce((a, b) => a + (b.end - b.start), 0);
            const avg = effortLevel(
              Math.round(
                averageEffort(
                  blocks.map((b) => ({ effort: b.task.effort, minutes: b.end - b.start })),
                ) ?? 0,
              ),
            );
            return (
              <div key={key} className="print-dayhead">
                <strong>
                  {SHORT[i]} {d.getDate()}.{d.getMonth() + 1}.
                </strong>
                <span>
                  {holidays.get(key) ?? (minutes > 0 ? formatMinutes(minutes) : '')}
                  {avg && !holidays.get(key) ? ` · Belastung ${avg.value}` : ''}
                </span>
                <span>
                  {hours[dayKeyOf(d)]
                    ? `Produktiv ${hours[dayKeyOf(d)]!.from}–${hours[dayKeyOf(d)]!.to}`
                    : ''}
                </span>
              </div>
            );
          })}
          <div className="print-hours">
            {rows.map((h) => (
              <span key={h} style={{ top: pct(h * 60) }}>
                {String(h).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {days.map((d) => {
            const wh = hours[dayKeyOf(d)];
            const blocks = blocksForDay(tasks, d);
            const layout = layoutBlocks(blocks);
            return (
              <div key={toDateInput(d)} className="print-day">
                {wh && (
                  <>
                    <i className="print-off" style={{ top: 0, height: pct(timeToMin(wh.from)!) }} />
                    <i className="print-off" style={{ top: pct(timeToMin(wh.to)!), bottom: 0 }} />
                  </>
                )}
                {Object.keys(hours).length > 0 && !wh && (
                  <i className="print-off" style={{ inset: 0 }} />
                )}
                {rows.map((h) => (
                  <i key={h} className="print-line" style={{ top: pct(h * 60) }} />
                ))}
                {rows.map((h) => (
                  <i key={`h${h}`} className="print-line half" style={{ top: pct(h * 60 + 30) }} />
                ))}
                {ghosts.map((g) => {
                  const part = ghostOnDay(g, d);
                  return part ? (
                    <div
                      key={`${g.group}-${part.start}`}
                      className="print-wait"
                      style={{
                        top: pct(part.start),
                        height: `${((part.end - part.start) / total) * 100}%`,
                      }}
                    >
                      Wartezeit {g.title}
                    </div>
                  ) : null;
                })}
                {blocks.map((b) => {
                  const pos = layout.get(b.task.id)!;
                  const level = effortLevel(b.task.effort);
                  return (
                    <div
                      key={b.task.id}
                      className="print-block"
                      style={{
                        top: pct(b.start),
                        height: `${((b.end - b.start) / total) * 100}%`,
                        left: `${(pos.col / pos.cols) * 100}%`,
                        width: `${100 / pos.cols}%`,
                        fontSize: `${fitFontPt(
                          `${formatTime(new Date(b.task.due_at!))} ${calendarTitle(b.task)}`,
                          COL_PT / pos.cols - 5,
                          ((b.end - b.start) / total) * GRID_PT - 4,
                        )}pt`,
                        ...(level ? { backgroundColor: level.bg, color: level.fg } : {}),
                        textDecoration: b.task.status === 'done' ? 'line-through' : undefined,
                      }}
                    >
                      <b>{formatTime(new Date(b.task.due_at!))}</b> {calendarTitle(b.task)}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        <p className="print-foot">
          Belastung: 1 grün (sehr leicht) · 2 gelb · 3 orange · 4 rot · 5 tiefviolett (extrem) ·
          schraffiert = Wartezeit · grau = ausserhalb der Produktivzeit (siehe «Produktiv» im
          Tageskopf) · feine Linie = halbe Stunde · gedruckt am{' '}
          {addDays(new Date(), 0).toLocaleDateString('de-CH')}
        </p>
      </div>
    </div>,
    document.body,
  );
}
