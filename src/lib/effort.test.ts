import { describe, expect, it } from 'vitest';
import { averageEffort, effortLevel, EFFORT, normalizeEffort } from './effort';

describe('Belastung', () => {
  it('kennt fünf Stufen von grün bis tiefviolett', () => {
    expect(EFFORT.map((e) => e.value)).toEqual([1, 2, 3, 4, 5]);
    expect(effortLevel(1)?.label).toBe('Sehr leicht');
    expect(effortLevel(5)?.label).toBe('Extrem');
    expect(effortLevel(5)?.bg).toBe('#4c1d95');
  });
  it('nimmt nur ganze Zahlen von 1 bis 5', () => {
    expect(normalizeEffort(3)).toBe(3);
    for (const v of [0, 6, 2.5, '3', null, undefined, NaN]) expect(normalizeEffort(v)).toBeNull();
  });
  it('mittelt nach Dauer und ignoriert Aufgaben ohne Angabe', () => {
    expect(
      averageEffort([
        { effort: 1, minutes: 30 },
        { effort: 5, minutes: 90 },
        { effort: null, minutes: 600 },
      ]),
    ).toBe(4);
    expect(averageEffort([{ effort: null, minutes: 30 }])).toBeNull();
  });
});
