---
titel: "App-Guidelines: eigener Charakter, Referenzen, was bei uns funktioniert"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Wie man den Baukasten- und KI-Look vermeidet, Referenz-Apps mit ihren Stärken und eine wachsende Liste, was in unseren Projekten gut lief."
sicherheit: allgemein
---

# Eigener Charakter, Referenzen, was bei uns funktioniert

Teil von [app-guidelines](app-guidelines.md). Regeln für Typo, Farbe und Bewegung: [app-guidelines-design](app-guidelines-design.md).

## Den Baukasten- und KI-Look vermeiden

Erkennungszeichen für „schnell zusammengesteckt“ (Allgemein, eigene Beobachtung):

- Lila-blauer Verlauf, Glas-Karten und Emojis als Icons ohne Grund.
- Standardschrift ohne Hierarchie, alles gleich groß und gleich fett.
- Jede Gruppe in einer Karte mit Rand und Schatten, Karten in Karten.
- Gleiche Abstände überall, keine Spannung zwischen eng und weit.
- Zentrierte Texte, Hero-Bereich mit drei Kästen darunter.
- Leere, Lade- und Fehlerzustände fehlen; Klicks ohne sichtbare Rückmeldung.
- Keine Übergänge: Bildschirme „springen“.

Gegenmittel:

1. **Ein Gedanke aus der Sache selbst** trägt die Optik (bei einer Sprach-App z. B. Schriftzeichen, Papier,
   Siegel), nicht ein Trend. (Allgemein)
2. **Eine Signatur-Interaktion**, an die man sich erinnert (z. B. wie eine richtige Antwort sich anfühlt), mit
   Sorgfalt gebaut statt zehn halbe. (Allgemein)
3. **Bewusst gewählte Schrift und Farbe** mit Begründung im ADR; leicht eingefärbte Neutraltöne. (Allgemein)
4. **Echte Inhalte** in allen Entwürfen, echte Längen, echte Sonderfälle. (Allgemein)
5. **Feinschliff als eigener Schritt** ([app-guidelines-design](app-guidelines-design.md)): Zustände, Übergänge, Haptik, Ausrichtung.
6. **Vergleich mit der Spitze:** Bildschirmfoto neben die beste Referenz legen und Unterschiede benennen.

## Referenzen und was sie besonders gut machen

Eigene Einschätzung (**Allgemein**), vor Gebrauch in der aktuellen App ansehen. Ideen übernehmen ja, Gestaltung
kopieren nein.

| App oder Seite | Stärke, von der wir lernen |
|---|---|
| Duolingo | Motivation: Serien, Fortschritt, Charakter, Feiern kleiner Erfolge mit Animation und Ton |
| Du Chinese | Lesetexte nach Stufe, Wort antippen zeigt Pinyin und Bedeutung, Audio mit Mitlesen |
| Things 3 | Ruhe und Klarheit, feine Typografie, sehr gute Animationen, wenige Funktionen perfekt |
| Linear | Tempo als Gestaltungsmerkmal, Dunkelmodus, präzise Abstände, Tastaturbedienung |
| Stripe (Website und Doku) | Klarheit bei komplexem Inhalt, Doku als Produkt, ruhige Farbführung |
| Apple Wetter | Daten schön und auf einen Blick, Hintergrund passt zum Zustand |
| Headspace, Calm | Wohlfühlfaktor, warme Farben, Illustration, sanfte Bewegung |
| Google-Apps mit Material 3 Expressive | Formwandel, Federbewegung, mutige Farbe innerhalb eines Systems |
| Airbnb | Designsystem mit Tokens über alle Plattformen, Bildsprache aus echten Fotos |

Quellen für Muster: Mobbin (mobbin.com, Bildschirme echter Apps), Material 3 und Apple HIG, Laws of UX
(lawsofux.com), Nielsen Norman Group (nngroup.com). (Allgemein)

## Was bei uns gut funktioniert hat

Wächst mit jedem Projekt. Neueste oben. Format: **Was** · **Warum es wirkte** · **Beleg** · Projekt. Nur Dinge, die
bestätigt sind (Rückmeldung des Auftraggebers, Test, Messung).

- **Klickbarer Prototyp vor dem Code** · Der Auftraggeber konnte Aufbau und Gefühl beurteilen, bevor Code entstand;
  Rückmeldung „schon ganz gut“ plus ein konkreter Wunsch (Wörter nach Themen). · Prototyp-Rückmeldung 15.12.2026 ·
  Sprach-Lern-App Dúdu
- **Wettbewerbsanalyse vor dem Bau** · Zehn Empfehlungen aus führenden Apps (ein Startknopf, Pinyin in Stufen,
  Bewertung nicht rot) wurden ohne Änderung freigegeben. · Freigabe 15.12.2026 · Dúdu
- **Eigener Charakter aus der Sache** · Papier-Hintergrund, Chinesisch-Rot als einzige Akzentfarbe, Serifenschrift
  für Schriftzeichen, Schriftzeichen als Tab-Icons, Icon als rotes Siegel; drei Icon-Entwürfe zur Wahl. · ADR 0004
  im Repo · Dúdu
- **Ein großer Startknopf je Bildschirm** für Nutzer ohne Erfahrung mit Lern-Apps. · ADR 0004 · Dúdu

## Was nicht gereicht hat (Lessons)

- **Funktion fertig heißt nicht Produkt fertig** · Erste Rückmeldung zur installierten App: Bedienung „nur semi“,
  wirkt wie eine kleine, schnell gebaute App. Ursache (**Vermutung**): Feinschliff fehlte (Zustände, Übergänge,
  Haptik, Abstände), es gab keine Leitlinie und keine Prüfung dafür. Maßnahme: diese Leitlinien, Feinschliff-
  Durchgang und Vergleich mit Referenz in der Definition of Done. · 15.12.2026 · Dúdu

Themen: #app-entwicklung #design #referenzen #lessons-learned
