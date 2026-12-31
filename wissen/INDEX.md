---
stand: 2026-12-30
sicherheit: belegt
---

# Index: was wo steht

| Thema | Ort |
|---|---|
| Regeln und Arbeitsablauf | [AGENTS.md](../AGENTS.md) |
| Gestaltung und Bedienung | [gestaltung.md](gestaltung.md) |
| App-Guidelines (projektübergreifend, aus dem Brain) | [guidelines/app-guidelines.md](guidelines/app-guidelines.md), [Definition of Done](guidelines/app-definition-of-done.md), [UX/UI](guidelines/app-guidelines-ux-ui.md), [Design](guidelines/app-guidelines-design.md), [Referenz-Apps](guidelines/app-design-referenzen.md), [Technik](guidelines/app-guidelines-technik.md), [Sicherheit](guidelines/app-guidelines-sicherheit.md) |
| Stand, Entscheidungen, Lessons | [stand.md](stand.md), [entscheidungen.md](entscheidungen.md), [lessons-learned.md](lessons-learned.md) (ältere: [Archiv](lessons-learned-archiv.md), [ältestes](lessons-learned-archiv-2.md)) |
| Architekturentscheidungen | [docs/adr/](../docs/adr/) |
| Änderungen | [CHANGELOG.md](../CHANGELOG.md) |
| Installation und Lizenzen | [README.md](../README.md) |
| Vorlagen Issue, PR, ADR | [.github/ISSUE_TEMPLATE/aufgabe.md](../.github/ISSUE_TEMPLATE/aufgabe.md), [.github/pull_request_template.md](../.github/pull_request_template.md), [docs/adr/0000-vorlage.md](../docs/adr/0000-vorlage.md) |
| Erinnerung: warum sie auf Android zwei Wecker hat | [ADR 0010](../docs/adr/0010-puenktliche-erinnerung.md), `modules/on-time-reminder/`, `src/ui/reminder.ts` |
| Volles Handy: warum die App dann ohne Updates startet | [ADR 0011](../docs/adr/0011-volles-handy.md), `modules/full-storage/`, `src/ui/font-files.android.ts` |
| iPhone und iPad im Simulator prüfen | [iphone.md](iphone.md) |
| Produktdateien für Releases | [tools/release-files.txt](../tools/release-files.txt) |
| Recherchen | [Best Practices der Großen (18.12.)](recherchen/2026-12-18-best-practices.md) |

## Plan-Kommentar (Schritt 3, ins Issue)

```markdown
**Übernommen:** <Werkzeug>, <Datum>, Branch `feature/<nr>`
**Eingelesen:** Pflichtlektüre vollständig, dazu …
**Recherche:** <Quelle mit Link> (Kernaussage)
**Plan**
1. …
**Messbare Ziele / Abnahme**
- [ ] …
**Annahmen:** … (Vermutung) · **Offen:** …
**Braucht OK vor dem Bau:** ja/nein
```

## Guidelines pflegen
Die Dateien in `wissen/guidelines/` sind Kopien der Brain-Seiten (Wissen/wiki). Neue allgemeingültige Lessons kommen
in die passende Guideline und als Notiz ins Brain, damit beide gleich bleiben. Projektbezogenes gehört in
`gestaltung.md`, `lessons-learned.md` oder ein ADR.

