// Neuigkeiten für die Update-Info beim Öffnen der App («Neu in der App»).
// REGEL: Bei jedem Update, das Nutzer bemerken, kommt hier OBEN ein neuer Eintrag dazu (siehe CLAUDE.md).
// Die id ist «JJJJ-MM-TT» (bei mehreren am selben Tag «JJJJ-MM-TT-2» usw.) und muss absteigend sortiert sein.

export interface ChangelogEntry {
  id: string;
  title: string;
  items: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    id: '2027-01-02',
    title: 'Gemeinsame Vorlagen',
    items: [
      'Vorlagen und Standardaufgaben kannst du jetzt mit deiner Partnerin teilen: Im Vorlagen-Editor unter «Wer sieht diese Vorlage?» eine gemeinsame Liste wählen. Alle Mitglieder der Liste sehen die Vorlage und können sie im Wochenplaner einplanen.',
      'Mitglieder mit Schreibrecht dürfen gemeinsame Vorlagen auch bearbeiten und löschen, Betrachter nur ansehen und verwenden. Gemeinsame Vorlagen sind mit «👥 geteilt» markiert.',
      'Einmalig nötig: die neue Datei im Ordner supabase/migrations in Supabase ausführen (siehe Anleitung im Chat).',
    ],
  },
  {
    id: '2027-01-01',
    title: 'Standardaufgaben auf allen Geräten aktuell',
    items: [
      'Standardaufgaben (Vorlagen), gespeicherte Filter und deine Einstellungen (z. B. Produktivzeit, Standardliste) erscheinen jetzt auf deinen anderen Geräten sofort, ohne dass du die App neu öffnen musst.',
      'Einmalig nötig: die neue Datei im Ordner supabase/migrations in Supabase ausführen (siehe Anleitung im Chat).',
    ],
  },
  {
    id: '2026-12-30-8',
    title: 'Wochenplan: Schrift im Druck passt sich an, Schritte statt Gesamttitel',
    items: [
      'Im Ausdruck und im PDF wird die Schrift pro Termin so gross wie möglich gewählt (5–9 pt) und der Text umgebrochen, damit er lesbar bleibt und vollständig dasteht.',
      'Bei mehrteiligen Aufgaben zeigt der Plan (Bildschirm, Druck, PDF) und der Kalender-Abo nur noch den Schritt, z. B. «Wäsche aufhängen» statt «Wäsche waschen: Wäsche aufhängen». In den Listen bleibt der volle Titel.',
    ],
  },
  {
    id: '2026-12-30-7',
    title: 'Erledigte Pendenzen wieder öffnen',
    items: [
      'Auf der Seite «Erledigt» (am PC im Menü, auf dem Handy neu auch unter «Mehr» → «Erledigte Pendenzen») öffnet ein Tipp auf den Haken eine Pendenz wieder. Ein Hinweis erklärt das jetzt oben auf der Seite.',
    ],
  },
  {
    id: '2026-12-30-6',
    title: 'Wochenplan drucken auch auf iPhone/iPad',
    items: [
      'In der App auf dem Home-Bildschirm tat «Drucken» nichts. Jetzt öffnet sich dort das Teilen-Menü mit dem Wochenplan als PDF: «Drucken» antippen, fertig.',
      'Neuer Knopf «📄 PDF» im Wochenplaner: erstellt den Plan als PDF (A4 hochkant, Plan quer) zum Teilen, Speichern oder Drucken.',
    ],
  },
  {
    id: '2026-12-30-5',
    title: 'Wochenplan: Produktivzeit im Druck, Halbstunden-Linien',
    items: [
      'Im Ausdruck steht über jedem Tag die eingestellte Produktivzeit, z. B. «Produktiv 09:00–21:00».',
      'Zwischen den vollen Stunden ist jetzt eine feine Linie für die halbe Stunde, die vollen Stunden haben eine kräftigere Linie. Das gilt auch in der Ansicht am Bildschirm.',
    ],
  },
  {
    id: '2026-12-30-4',
    title: 'Wochenplan drucken',
    items: [
      'Im Wochenplaner gibt es den Knopf «🖨️ Drucken». Das Blatt wird hochkant (A4) bedruckt, der Plan steht aber quer darauf – du musst nur das Papier drehen.',
      'Kopfzeile mit Kalenderwoche und Datum von Montag bis Sonntag, z. B. «KW 50 · 7. Dezember bis 13. Dezember 2026».',
      'Gedruckt werden Termine mit Belastungsfarben, Wartezeiten (schraffiert), Feiertage und die Produktivzeit (ausserhalb grau). Im Druckdialog «Hintergrundgrafiken» einschalten, damit die Farben erscheinen.',
    ],
  },
  {
    id: '2026-12-30-3',
    title: 'Dokument scannen: PDF, Word und Excel',
    items: [
      'Neben Fotos kannst du jetzt auch Dateien wählen: PDF, Word (.docx), Excel (.xlsx) und Textdateien (.txt, .csv).',
      'Word, Excel und Text werden direkt auf dem Gerät gelesen, die KI ist optional. PDF-Dateien (bis 4,5 MB) liest nur die KI.',
      'Ältere Formate (.doc, .xls) bitte als .docx / .xlsx oder PDF speichern.',
    ],
  },
  {
    id: '2026-12-30-2',
    title: 'Dokument scannen: Anweisung an die KI',
    items: [
      'Beim Scannen mit KI kannst du jetzt zusätzlich einen Befehl eintippen, z. B. «Nur die Termine im März übernehmen» oder «Fristen ignorieren».',
      'Das Feld ist optional und gilt nur für «Mit KI lesen».',
    ],
  },
  {
    id: '2026-12-30',
    title: 'Wochenplaner: eigene Aufgaben, Produktivzeit',
    items: [
      'Im Plan kannst du jetzt direkt eigene Aufgaben erfassen (z. B. Mittagspause, Sport): «＋ Einplanen» → «Eigene Aufgabe», mit Titel, Zeit, Dauer und Belastung. Sie erscheint auch in deinen Pendenzen.',
      '«Arbeitszeit» heisst jetzt «Produktivzeit».',
    ],
  },
  {
    id: '2026-12-29-4',
    title: 'Neu: Belastungsanzeige',
    items: [
      'Jede Pendenz und jede Vorlage hat eine Belastung von 1 (sehr leicht) bis 5 (extrem). Du wählst sie im Editor über die Zahlen unter «Belastung».',
      'Die Farbe zeigt sie auf einen Blick: 1 grün, 2 gelb, 3 orange, 4 rot, 5 tiefviolett. In der Liste steht sie als farbiger Kreis neben dem Titel.',
      'Im Wochenplaner sind die Blöcke nach Belastung eingefärbt, und über jedem Tag siehst du die geplante Zeit mit der durchschnittlichen Belastung.',
      'Einmalig nötig: die neue Datei im Ordner supabase/migrations in Supabase ausführen (siehe Anleitung im Chat).',
    ],
  },
  {
    id: '2026-12-29-3',
    title: 'Standardaufgaben = Vorlagen',
    items: [
      'Standardaufgaben erfasst du jetzt als Vorlagen (Menü «Vorlagen»): neu mit Dauer, optionaler fester Startzeit und mehreren Schritten (Aufwand / Wartezeit).',
      'Alle Vorlagen lassen sich im Wochenplaner einplanen und beim Erfassen einer Pendenz wählen.',
    ],
  },
  {
    id: '2026-12-29-2',
    title: 'Neu: Wochenplaner',
    items: [
      'Neue Rubrik «Wochenplaner» (Reiter «Planer», am PC im Menü): ein Stundenplan der Woche im Schweizer Format – Montag zuerst, 24-Stunden-Zeit, Kalenderwoche und Feiertage deines Kantons.',
      'Pendenzen bekommen eine Dauer und werden in den Tag eingeplant. Tippe auf eine freie Stelle oder auf «＋ Einplanen».',
      'Standardaufgaben sind jetzt deine Vorlagen: Beim Erfassen einer Vorlage (Menü «Vorlagen» oder Reiter «Standardaufgaben») gibst du Dauer, optional eine feste Startzeit und bei Bedarf mehrere Schritte an. Beim Einplanen sind Dauer und Startzeit änderbar.',
      'Mehrteilige Aufgaben, z. B. Wäsche waschen: 10 min Aufwand, 2 h 30 min Wartezeit (du bist frei), danach 15 min aufhängen. Die Wartezeit wird im Plan schraffiert angezeigt.',
      'Arbeitszeiten pro Wochentag (optional, z. B. 09:00–21:00 Uhr): Zeit ausserhalb wird abgedunkelt.',
      'Einmalig nötig: die neue Datei im Ordner supabase/migrations in Supabase ausführen (siehe Anleitung im Chat). Bis dahin werden die Arbeitszeiten nur auf diesem Gerät gespeichert.',
    ],
  },
  {
    id: '2026-12-29',
    title: 'Daily-Shuffle: nur noch das Glücksrad',
    items: [
      'Der Reiter «Shuffle» enthält jetzt nur noch das Glücksrad (🎡). Spielautomat und Rubbellos wurden entfernt.',
    ],
  },
  {
    id: '2026-10-25',
    title: 'Daily-Shuffle, Standardliste und neue Hintergrundfarben',
    items: [
      'Neuer Reiter «Shuffle» (🎰): Das Glück entscheidet, welche Pendenz als Nächstes dran ist. Du wählst zwischen Spielautomat, Glücksrad und Rubbellos. Wahlweise aus «Heute & überfällig» oder allen offenen Pendenzen, auf Wunsch mit Bevorzugung wichtiger Pendenzen.',
      'Neu in den Einstellungen: eine Standardliste für neue Pendenzen. Beim Erfassen lässt sie sich pro Pendenz ändern.',
      'Die Kalender-Auswahl lässt sich jetzt zuverlässig speichern; fehlt noch die Datenbank-Erweiterung, merkt sich die App die Einstellung auf dem Gerät und sagt dir Bescheid.',
      'Hellmodus: am PC bleibt der Hintergrund rosa, auf dem iPhone ist er ein sanftes Grau.',
      'Fehlt die Datenbank-Erweiterung noch, erscheint keine Fehlermeldung mehr beim Ändern der Standards; die App merkt sie sich auf dem Gerät.',
    ],
  },
  {
    id: '2026-10-24-2',
    title: 'Kalender: du bestimmst, was im Kalender erscheint',
    items: [
      'Neu in den Einstellungen: «Neue Pendenzen standardmässig im Kalender anzeigen» (ein/aus).',
      'Beim Erfassen gibt es die Auswahl «📆 Im Kalender anzeigen». Sie startet mit deinem Standard und lässt sich pro Pendenz ändern.',
      'Gilt für das Kalender-Abo (iPhone, Google, Outlook). Bereits erfasste Pendenzen bleiben im Kalender.',
    ],
  },
  {
    id: '2026-10-24',
    title: 'Foto-Scan: du wählst, ob die KI mitliest',
    items: [
      'Beim Dokument-Scan wählst du jetzt selbst: «Mit KI lesen» (genauer) oder «Nur auf diesem Gerät lesen» (das Foto bleibt auf dem Gerät).',
      'Neu: Diese Info zu den letzten Änderungen erscheint nach jedem Update beim Öffnen der App.',
    ],
  },
  {
    id: '2026-10-23',
    title: 'Updates, Farbe und KI-Scan',
    items: [
      'Updates werden automatisch übernommen, ohne dass du die App neu laden musst.',
      'Der Hellmodus hat einen rosa Hintergrund (kräftiger als zuerst).',
      'Dokumente und Briefe lassen sich per Kamera scannen (📷 neben der Schnelleingabe); Termine werden erkannt und als Pendenz angeboten.',
      'Erledigte Pendenzen verschwinden schneller aus dem Kalender-Abo.',
      'Bei «Wiederholen alle …» lässt sich die Zahl jetzt löschen und neu eingeben.',
    ],
  },
];

export const LATEST_CHANGELOG_ID = CHANGELOG[0].id;

/** Einträge, die neuer sind als der zuletzt gesehene (ohne Angabe: alle). */
export function unseenEntries(lastSeen: string | null, entries = CHANGELOG): ChangelogEntry[] {
  if (!lastSeen) return entries;
  return entries.filter((e) => e.id > lastSeen);
}
