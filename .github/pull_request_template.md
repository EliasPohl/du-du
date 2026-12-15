## Übergabebericht

**Aufgabe:** Closes #   **Bearbeitet von:** <Werkzeug, Datum>
**Eingelesen:** <Pflichtlektüre und Aufgabendateien>

### Was geändert

### Warum so
<!-- Entscheidung, verworfene Alternativen, ADR -->

### Geprüft und gemessen
- [ ] `npm run check` grün (Unit-Tests: )
- [ ] `npm run build:web && npm run e2e` (bei sichtbaren Änderungen)
- Messwerte gegen die Ziele:

### Definition of Done ([Liste](../wissen/guidelines/app-definition-of-done.md), Nicht Zutreffendes begründen)
- [ ] Ziel in einem Satz aus Nutzersicht, Abnahmekriterien erfüllt, ein klarer Hauptknopf je Bildschirm
- [ ] Alle Zustände: leer, lädt, Fehler, offline, viel Inhalt, erster Start
- [ ] Rückmeldung auf jede Berührung, einfache und einheitliche Texte
- [ ] Feinschliff-Durchgang ([Design](../wissen/guidelines/app-guidelines-design.md)), Vergleich mit Referenz-App notiert
- [ ] Nur Tokens aus `src/ui/theme.ts`, Bausteine aus `src/ui/kit.tsx`
- [ ] Bilder angesehen: hell, dunkel, 360 dp, große Schrift (`node tools/screens.mjs`)
- [ ] Berührflächen ≥ 48 dp, Kontrast ≥ 4,5 : 1, Bezeichnung und Rolle für TalkBack, „Bewegung reduzieren“ beachtet
- [ ] Logik als reine Funktion mit Tests (auch Grenz- und Fehlerfall), Hauptablauf als E2E-Test, je Fehler ein Test
- [ ] Im Release-Build auf echtem Gerät geprüft (oder als offen markiert)
- [ ] Keine `console.log`-Reste, kein `any`, neue Pakete begründet
- [ ] Gespeicherte Daten überleben Neustart und Update, keine Geheimnisse, keine Daten nach außen

### Abnahmekriterien

### Annahmen und offene Punkte
<!-- Belegt / Allgemein / Vermutung / Offen -->

### Wissen nachgetragen
- [ ] CHANGELOG  - [ ] Stand  - [ ] Entscheidung/ADR/Lessons  - [ ] `npm run wissen` grün

### Was nächstes Mal besser

### Neue Aufgaben

### Für Elias
<!-- nummerierte Schritte mit fertigen Befehlen -->
