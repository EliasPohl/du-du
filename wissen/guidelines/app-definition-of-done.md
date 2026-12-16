---
titel: "App-Guidelines: Definition of Done je Feature"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Checkliste, die jedes App-Feature erfüllt, bevor der PR gemergt wird: Nutzer, Qualität, Tests, Barrierefreiheit, Performance, Wissen."
sicherheit: allgemein
---

# Definition of Done je Feature

Ein Feature ist erst fertig, wenn **jeder** Punkt abgehakt oder begründet als „nicht zutreffend“ markiert ist. Die
Liste gehört als Checkliste in die PR-Vorlage. Begründungen auf [app-guidelines-ux-ui](app-guidelines-ux-ui.md), [app-guidelines-design](app-guidelines-design.md),
[app-guidelines-technik](app-guidelines-technik.md) und [app-guidelines-sicherheit](app-guidelines-sicherheit.md). Einstieg: [app-guidelines](app-guidelines.md).

## Nutzer und Bedienung

- [ ] Ziel des Features in einem Satz aus Sicht des Nutzers; Abnahmekriterien erfüllt.
- [ ] Hauptaufgabe mit höchstens so vielen Schritten wie geplant; ein klarer Hauptknopf je Bildschirm.
- [ ] Alle Zustände gebaut: leer, lädt, Fehler, offline, sehr viel Inhalt, erster Start.
- [ ] Fehlermeldungen sagen, was passiert ist und was der Nutzer tun kann; nichts geht ohne Rückfrage oder
      Rückgängig verloren.
- [ ] Rückmeldung auf jede Berührung in unter 100 ms (sichtbar, ggf. Haptik); längere Vorgänge mit Fortschritt.
- [ ] Texte in einfacher Sprache, einheitliche Begriffe, keine Fachwörter.
- [ ] Feinschliff-Durchgang aus [app-guidelines-design](app-guidelines-design.md) erledigt; Vergleich mit der stärksten Referenz-App
      notiert.
- [ ] Nur Design-Tokens genutzt (keine Farbwerte, Abstände oder Schriftgrößen direkt im Bildschirm).
- [ ] Bild der Änderung gezeigt (hell und dunkel, kleines und großes Handy), bei sichtbaren Änderungen vor dem Bau.

## Barrierefreiheit

- [ ] Berührflächen mindestens 48 × 48 dp, 8 dp Abstand.
- [ ] Kontrast Text mindestens 4,5 : 1, große Schrift und Symbole 3 : 1; Information nie nur über Farbe.
- [ ] Mit größter Systemschrift geprüft: nichts abgeschnitten, nichts überlappt.
- [ ] Jedes bedienbare Element hat Bezeichnung und Rolle für Screenreader (TalkBack/VoiceOver), sinnvolle Reihenfolge.
- [ ] „Bewegung reduzieren“ wird beachtet.

## Technik und Qualität

- [ ] TypeScript strict ohne `any` und ohne `@ts-ignore`; Lint ohne Warnungen.
- [ ] Logik in reinen Funktionen mit Unit-Tests, einschließlich Grenzfällen; Fehlerfall getestet.
- [ ] Hauptablauf des Features als E2E-Test; bei Oberfläche Bildvergleich aktualisiert und angesehen.
- [ ] Für jeden behobenen Fehler ein Test, der ihn vorher gefangen hätte.
- [ ] Im Release-Build auf einem echten Gerät geprüft, nicht nur im Entwicklungsmodus oder Web.
- [ ] Flüssig: keine sichtbaren Ruckler beim Scrollen und bei Animationen; Startzeit nicht schlechter als vorher.
- [ ] Schwache Handys: Leistungstest mit gedrosselter CPU grün, JS-Bundle und APK im Budget ([Technik](app-guidelines-technik.md#performance-budget)); keine neue Rechenlast auf dem Gerät ohne Messung.
- [ ] Keine `console.log`-Reste, keine toten Dateien, keine auskommentierten Blöcke.
- [ ] Neue Pakete begründet (gepflegt, Lizenz passt, mit der SDK-Version verträglich).

## Daten und Sicherheit

- [ ] Gespeicherte Daten überleben Neustart und App-Update (Migration getestet, falls Format geändert).
- [ ] Keine Geheimnisse im Code oder Repo; nur nötige Berechtigungen, zum Zeitpunkt des Bedarfs erfragt.
- [ ] Keine neuen Daten nach außen, ohne dass es entschieden und dokumentiert ist.

## Abschluss

- [ ] CI grün (Typen, Lint, Tests, Build).
- [ ] CHANGELOG, Stand, ggf. Entscheidung, ADR und Lesson im selben PR nachgetragen.
- [ ] Übergabebericht mit Messwerten gegen die Ziele und „Was nächstes Mal besser“.

Themen: #app-entwicklung #definition-of-done #checkliste #qualitaet
