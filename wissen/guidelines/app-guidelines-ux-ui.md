---
titel: "App-Guidelines: Bedienung, Gestaltung, Barrierefreiheit"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Regeln für Usability und UI: Plattform-Standards, Zustände, Rückmeldung, Bewegung, Barrierefreiheit mit Zahlen, Prüfung mit echten Nutzern."
sicherheit: allgemein
---

# Bedienung, Gestaltung, Barrierefreiheit

Teil von [app-guidelines](app-guidelines.md). Abnahme über [app-definition-of-done](app-definition-of-done.md). Aussehen im Detail (Typo, Farbe, Tokens,
Bewegung, Web): [app-guidelines-design](app-guidelines-design.md); Referenzen und eigene Erfahrungen: [app-design-referenzen](app-design-referenzen.md).

## Plattform-Standards

- **Android:** Material Design 3 (m3.material.io): Komponenten, Farbrollen, Typo-Skala, Bewegung. **iOS:** Human
  Interface Guidelines (developer.apple.com/design/human-interface-guidelines). Systemverhalten nicht brechen:
  Zurück-Geste und Zurück-Taste, Dunkelmodus, Systemschriftgröße, Tastatur schiebt Inhalt nicht weg. (Allgemein)
- **Ein Designsystem im Code:** Farben, Abstände, Radien, Schriftgrößen nur aus einer Theme-Datei; Bausteine
  (Knopf, Karte, Liste, Leerzustand) einmal bauen und überall nutzen. Keine Einzelwerte in Bildschirmen. (Allgemein)
- **Abstands-Raster** von 4 bzw. 8 dp, wenige Schriftgrößen, eine Akzentfarbe für die Hauptaktion. (Allgemein)

## Usability-Regeln

1. **Eine Hauptaufgabe je Bildschirm**, ein hervorgehobener Hauptknopf, in Daumenreichweite unten. (Allgemein)
2. **Sichtbarkeit des Zustands:** Der Nutzer weiß immer, wo er ist, was gerade passiert und was als Nächstes kommt
   (Nielsens zehn Heuristiken, nngroup.com/articles/ten-usability-heuristics). (Allgemein)
3. **Alle Zustände entwerfen:** leer (mit Hinweis, was zu tun ist), lädt (Skelett statt Kreisel, wenn länger als
   etwa 300 ms), Fehler (was ist passiert, was tun), offline, sehr lange Texte, erster Start. (Allgemein)
4. **Verzeihend:** Rückgängig statt „Sind Sie sicher?“, wo möglich; nichts Eingegebenes geht durch Zurück, Drehen
   oder App-Wechsel verloren. (Allgemein)
5. **Erst Wert, dann Fragen:** Einführung kurz, überspringbar; Berechtigungen erst, wenn die Funktion gebraucht
   wird, mit Satz, wofür. (Allgemein)
6. **Sprache:** kurz, freundlich, gleiche Wörter für gleiche Dinge, Verben auf Knöpfen („Weiter lesen“ statt „OK“).
   (Allgemein)
7. **Weniger ist mehr:** Jede Option, die nicht die meisten brauchen, kommt in die Einstellungen oder fällt weg.
   Erster Entwurf wirkt oft überladen (Lesson aus [Wissen im Repo (wissen/INDEX.md)](../INDEX.md)). (Belegt)

## Rückmeldung und Bewegung (Microinteractions)

- Jede Berührung zeigt sofort eine Reaktion (gedrückter Zustand, Ripple), Ziel unter 100 ms. Wichtige Momente
  (richtig, fertig, Serie) mit kleiner Animation und leichter Haptik feiern, aber nicht bei jeder Aktion.
  (Allgemein)
- Animationen erklären, woher etwas kommt und wohin es geht; Dauer meist 150 bis 300 ms, Übergänge mit
  Ease-Kurven aus Material Motion bzw. iOS-Standard. Nichts blockiert die Bedienung während einer Animation.
  (Allgemein)
- Animationen laufen auf dem UI-Thread (in React Native: Reanimated-Worklets oder `useNativeDriver: true`), damit
  sie auch bei beschäftigtem JS flüssig bleiben. **Belegt:** reactnative.dev/docs/performance,
  expo.dev/blog/best-practices-for-reducing-lag-in-expo-apps.
- Systemeinstellung „Bewegung reduzieren“ beachten. (Allgemein)

## Barrierefreiheit (mit Zahlen)

| Regel | Wert | Quelle |
|---|---|---|
| Berührfläche | mindestens 48 × 48 dp (etwa 9 mm), 8 dp Abstand | **Belegt:** support.google.com/accessibility/android/answer/7101858 |
| Berührfläche iOS | mindestens 44 × 44 pt | Allgemein: Apple HIG, Abschnitt Accessibility |
| Mindestgröße Web | 24 × 24 CSS-px (WCAG 2.2, 2.5.8, Stufe AA) | **Belegt:** w3.org/WAI/WCAG22/Understanding/target-size-minimum |
| Kontrast | Text 4,5 : 1, große Schrift und Bedienelemente 3 : 1 | Allgemein: WCAG 2.2, 1.4.3 und 1.4.11 |
| Schriftgröße | Fließtext ab 16 sp, mit Systemschrift bis 200 % ohne Abschneiden | Allgemein |

- Jedes bedienbare Element: `accessibilityLabel`, Rolle, Zustand; Reihenfolge für TalkBack/VoiceOver sinnvoll.
- Information nie nur über Farbe (zusätzlich Symbol oder Text).
- Für ältere oder unerfahrene Nutzer: größere Schrift und Flächen als Standard, weniger Gesten, sichtbare Knöpfe
  statt versteckter Wischaktionen. (Allgemein)

## Prüfen

- **Bild vor dem Bau** (Skizze oder Prototyp) bei jeder sichtbaren Änderung, danach Bildschirmfoto hell und dunkel,
  kleines (360 dp) und großes Handy, größte Systemschrift. (Allgemein)
- **Fünf-Sekunden-Test:** Versteht man ohne Erklärung, was der Bildschirm will? (Allgemein)
- **Mit echten Nutzern:** Schon drei bis fünf Personen finden die meisten Bedienprobleme (nngroup.com/articles/
  why-you-only-need-to-test-with-5-users). Aufgabe geben, zusehen, nicht helfen, notieren, wo sie zögern.
  (Allgemein)
- **Automatisch:** Android Accessibility Scanner bzw. Lint-Regeln für Barrierefreiheit, axe für Web-Exporte.
  (Allgemein)
- Messbare Ziele je Bildschirm: Schritte bis zum Ziel, Zeit bis zur ersten sinnvollen Aktion, Fehlbedienungen im
  Test. (Allgemein)

Themen: #app-entwicklung #ux #ui #barrierefreiheit #material3
