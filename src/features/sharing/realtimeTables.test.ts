import { describe, expect, it } from 'vitest';
import { TABLES } from './realtimeTables';

describe('Echtzeit-Abgleich', () => {
  it('umfasst Vorlagen (Standardaufgaben), Filter und Profil-Einstellungen', () => {
    expect(TABLES.templates).toEqual([['templates']]);
    expect(TABLES.saved_filters).toEqual([['saved-filters']]);
    expect(TABLES.profiles).toEqual([['profile']]);
  });
});
