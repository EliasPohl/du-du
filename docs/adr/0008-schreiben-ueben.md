# ADR 0008: Schriftzeichen schreiben üben

Stand: 17.12.2026 · Status: angenommen

## Anlass
Elias wünscht sich eine eigene Übung, in der man Zeichen selbst zeichnet, mit Stift oder Finger. Sein Vater liegt
bei HSK 3 bis 4 und hat ein Samsung Galaxy mit S Pen. Skritter, HelloChinese und hanzi-writer zeigen, wie das geht:
Strich für Strich nachschreiben, jeder Strich wird sofort geprüft. Lesen, Nachsprechen und Wiederholen bleiben unverändert.

## Entscheidung
- Eigener Bildschirm `/write` im Stapel, kein vierter Tab (der Wisch zwischen den Tabs würde mit dem Zeichnen kollidieren).
  Einstiege: Karte „Zeichen schreiben“ auf der Startseite (Runde mit 6 Wörtern) und „Schreiben üben“ im Wort-Fenster
  (`/write?w=…`, nur dieses Wort).
- Prüfung pro Strich in `src/lib/writing.ts`, ohne Netz und ohne Modell: Punkte in das Raster der Strichdaten
  (Make Me a Hanzi, ADR 0006) umrechnen, auf 24 Punkte verteilen und mit der Mittellinie vergleichen:
  Anfang und Ende nah genug, Richtung stimmt, mittlerer Abstand klein, Form nach Lage und Größe normiert ähnlich
  (diskreter Fréchet-Abstand). Grenzen in `LIMITS`, durch Unit-Tests mit echten Zeichen abgesichert.
- Rückmeldung wie Skritter: richtiger Strich erscheint sauber in Tusche; falscher bleibt kurz als rote Spur mit einem
  Satz, was nicht passt (Richtung, Ort, Länge, Form, „später dran“). Nach zwei Fehlversuchen leuchtet der gesuchte Strich auf.
- Zwei Stufen: „Mit Vorlage“ (alle Striche blass im Hintergrund) und „Aus dem Kopf“. „Vorführen“ zeigt die
  Strichfolge-Animation in Feldgröße.
- Auswahl der Runde: zuerst Wörter in der Wiederholung, dann noch nie geschriebene Wörter der eigenen Stufe.
  Gezählt wird in `progress.written` (Wort → Anzahl), alte Speicherstände bleiben gültig.
- Eingabe über die Responder-Props von `View` statt PanResponder: der Strich gehört ganz dem Feld, nichts scrollt mit.

## Alternativen
- Handschrifterkennung (ML Kit Digital Ink): braucht Google-Dienste und Download, prüft keine Strichfolge.
- hanzi-writer im WebView: schwerer, langsamer auf schwachen Handys, Web-Abhängigkeit.
- Vierter Tab: kollidiert mit dem Wischen und macht die Leiste voller.

## Folgen
- Keine neuen Pakete, keine neue APK nötig (läuft per OTA).
- Stift und Finger gehen gleich; S Pen liefert dichtere Punkte, die Prüfung verteilt ohnehin neu.
