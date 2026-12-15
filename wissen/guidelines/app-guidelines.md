---
titel: "App-Guidelines: Einstieg und Lern-Kreislauf"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Pflichtlektüre für jeden Agenten vor App-Arbeit: Grundsätze, welche Leitlinie wofür, Definition of Done, wie die Leitlinien wachsen."
sicherheit: allgemein
---

# App-Guidelines: Einstieg und Lern-Kreislauf

**Für jeden KI-Agenten, der an einer App arbeitet (Mobil oder Web), vor der ersten Handlung zu lesen.** Ziel: Apps,
die sich wie die besten am Markt anfühlen, nicht wie ein schneller Prototyp. Stand Dezember 2026, Quellen auf den
Unterseiten. Kennzeichnung: **Belegt** (Quelle verlinkt), **Allgemein** (übliche Praxis), **Vermutung**, **Offen**.

## Fünf Grundsätze

1. **Der Nutzer zuerst.** Jede Entscheidung beginnt mit der Frage: Was will die Person in diesem Moment tun, und
   wie schnell, sicher und angenehm schafft sie es? Ein Bildschirm, eine Hauptaufgabe, ein Hauptknopf. (Allgemein)
2. **Plattform-Standard vor eigener Erfindung.** Material 3 auf Android, Human Interface Guidelines auf iOS. Nutzer
   kennen diese Muster; Abweichen braucht einen Grund. (Allgemein)
3. **Messen statt behaupten.** Ziele vorher als Zahl festlegen (Startzeit, Bildrate, Fehlerquote, Schritte bis zum
   Ziel), danach messen. „Fühlt sich gut an“ reicht nicht. (Allgemein)
4. **Fehler früh fangen.** Je später ein Fehler gefunden wird, desto teurer: Typen und Lint im Editor, Unit-Tests
   beim Commit, E2E vor dem Merge, Absturzberichte nach dem Release. (Allgemein)
5. **Jeder Fehler wird zur Regel.** Was einmal schiefging, steht danach als Lesson und, wenn es allgemein gilt, als
   Regel in diesen Leitlinien oder als automatischer Test. (Allgemein)

## Welche Leitlinie wofür

| Die Aufgabe betrifft | Lesen |
|---|---|
| jede App-Aufgabe | diese Seite und [app-definition-of-done](app-definition-of-done.md) |
| Oberfläche, Bedienung, Texte, Barrierefreiheit | [app-guidelines-ux-ui](app-guidelines-ux-ui.md) |
| Aussehen: Typografie, Farbe, Raster, Tokens, Icons, Bewegung, Web-Design | [app-guidelines-design](app-guidelines-design.md) und [app-design-referenzen](app-design-referenzen.md) |
| Code, Architektur, Tests, Performance, CI, Release | [app-guidelines-technik](app-guidelines-technik.md) |
| Daten, Berechtigungen, Netz, Login, Geheimnisse | [app-guidelines-sicherheit](app-guidelines-sicherheit.md) |
| Arbeitsablauf, Git, Wissen im Repo | [Arbeitsablauf (AGENTS.md)](../../AGENTS.md), [Arbeitsablauf (AGENTS.md)](../../AGENTS.md), [Wissen im Repo (wissen/INDEX.md)](../INDEX.md) |

Projektregeln (die AGENTS.md des Repos) gehen vor, wenn sie strenger oder genauer sind. Widersprechen sie diesen
Leitlinien, wird gefragt, nicht geraten.

## Verankerung in jedem App-Repo

In die Pflichtlektüre der `AGENTS.md` (Abschnitt „Start“) gehört eine Zeile, die auf eine Kopie dieser Leitlinien im
Repo zeigt (zum Beispiel `wissen/guidelines/`), dazu in der Tabelle „Die Aufgabe betrifft“ je Bereich die passende
Unterseite. Die Definition of Done steht in der PR-Vorlage als Checkliste. Der Einlese-Nachweis nennt zusätzlich
**eine Regel aus den Leitlinien, die für die Aufgabe gilt**, und wie sie eingehalten wird.

Die Kopie im Repo ist die Arbeitsfassung, das Brain die Quelle für alle Projekte: Was in einem Projekt dazugelernt
wird und allgemein gilt, kommt zurück ins Brain (siehe unten).

## Lern-Kreislauf: wie die Leitlinien besser werden

| Wann | Was | Wohin |
|---|---|---|
| wenn etwas im Design gut ankam (Rückmeldung, Test, Messung) | Eintrag „Was bei uns gut funktioniert hat“ | [app-design-referenzen](app-design-referenzen.md) |
| bei jedem Fehler, der durchgerutscht ist | kurze Ursachenanalyse: Was ist passiert, warum hat kein Test oder keine Regel es gefangen, welche Maßnahme fängt es künftig | Lesson im Repo; Test oder Lint-Regel, die genau diesen Fehler fängt |
| am Ende jeder Aufgabe | Übergabebericht mit Abschnitt „Was nächstes Mal besser“ | PR |
| nach jedem Release oder Meilenstein | kurze Rückschau: Was lief gut, was schlecht, was ändern wir (höchstens drei Maßnahmen) | `wissen/lessons-learned.md`, Maßnahmen als Issues |
| wenn eine Lesson in zwei Projekten vorkommt oder allgemein gilt | als Regel in die passende Leitlinie, mit Datum und Quelle | diese Seiten im Brain, danach Kopie in die Repos |
| alle drei Monate | Leitlinien gegen den aktuellen Stand prüfen (neue SDK-Versionen, Material/HIG-Änderungen, WCAG), `stand:` setzen | diese Seiten |

Regeln für den Kreislauf: **ohne Schuldzuweisung** (es geht um Lücken im Ablauf, nicht um Fehler von Personen oder
Agenten); **höchstens drei Maßnahmen** je Rückschau, sonst wird keine umgesetzt; jede Maßnahme mit Prüfung, ob sie
wirkt. Eine Regel, die sich automatisch prüfen lässt (Test, Lint, Skript in CI), ist besser als eine geschriebene.
(Allgemein)

## Was „das Beste am Markt“ konkret heißt

Vor jedem neuen Bildschirm oder jeder neuen Funktion: zwei bis drei führende Apps derselben Art ansehen und notieren,
wie sie es lösen (Recherche mit Quelle). Ideen übernehmen ist erlaubt, Code und Gestaltung kopieren nicht. Das
Ergebnis wird gegen die Ziele aus der Planung gemessen, nicht gegen den eigenen Geschmack. (Allgemein)

Themen: #app-entwicklung #guidelines #ki-agenten #arbeitsweise #lessons-learned
