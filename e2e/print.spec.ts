import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { mockSupabase } from './mockSupabase';

test('Wochenplan drucken: Kopfzeile mit KW, Montag bis Sonntag; A4 hochkant, eine Seite', async ({
  page,
}) => {
  const db = await mockSupabase(page);
  await page.goto('/Pendenzenliste/');
  await expect(page).toHaveURL(/#\/heute$/);
  await expect(page.getByRole('link', { name: /Persönlich/ })).toBeVisible();
  const listId = db.lists[0].id as string;
  const mon = new Date();
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const at = (h: number, m = 0, add = 0) =>
    new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + add, h, m).toISOString();
  const row = (id: string, title: string, due: string, min: number, effort: number | null) => ({
    id,
    list_id: listId,
    title,
    notes_md: '',
    due_at: due,
    due_all_day: false,
    duration_min: min,
    priority: 'medium',
    status: 'open',
    assignee_id: null,
    rrule: null,
    repeat_mode: 'fixed',
    repeat_after_days: null,
    focus_date: null,
    in_calendar: true,
    effort,
    completed_at: null,
    deleted_at: null,
    position: 0,
    created_at: due,
    updated_at: due,
    subtasks: [],
  });
  db.profile.work_hours = { mo: { from: '09:00', to: '21:00' } };
  db.tasks.push(
    row('p1', 'Zahnarzt', at(9, 0), 60, 2),
    row('p2', 'Projekt abschliessen', at(10, 0, 2), 180, 5),
    row('p3', 'Sport', at(18, 30, 4), 90, 4),
  );
  await page.goto('/Pendenzenliste/#/wochenplaner');
  await page.reload();
  await expect(page.getByRole('button', { name: /Zahnarzt/ })).toBeVisible();

  await page.emulateMedia({ media: 'print' });
  const title = page.locator('.print-title');
  await expect(title).toBeVisible();
  await expect(title).toHaveText(/^KW \d+ · \d+\. \w+( \d{4})? bis \d+\. \w+ \d{4}$/);
  await expect(page.locator('.print-block')).toHaveCount(3);
  await expect(page.locator('.print-line.half').first()).toBeAttached();
  await expect(page.locator('.print-dayhead').first()).toContainText('Produktiv 09:00–21:00');
  await expect(page.getByRole('heading', { name: /Wochenplaner/ })).toBeHidden();

  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const text = pdf.toString('latin1');
  expect(text.match(/\/Type\s*\/Page\b/g)).toHaveLength(1); // genau eine Seite
  const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(text)!;
  expect(Number(box[1])).toBeCloseTo(595, 0); // A4 hochkant (Breite < Höhe)
  expect(Number(box[2])).toBeCloseTo(842, 0);
  await page.screenshot({ path: 'test-results/print-preview.png' });
  writeFileSync('test-results/wochenplan.pdf', pdf);

  // PDF-Weg (für die App auf dem Home-Bildschirm, wo window.print() nichts tut)
  await page.emulateMedia({ media: 'screen' });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Wochenplan als PDF/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^Wochenplan-KW\d+-\d{4}\.pdf$/);
  await file.saveAs('test-results/wochenplan-app.pdf');
});
