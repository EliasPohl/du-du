---
stand: 2027-01-02
sicherheit: gemischt
---

# iPhone und iPad: prüfen ohne eigenes Gerät

Dúdu gibt es zum Installieren nur für Android. Auf dem iPhone läuft die Web-Version, und die App selbst lässt sich im Simulator prüfen. Das
geht ohne Mac und ohne Apple-Konto, denn für öffentliche Repos sind die Macs von GitHub
[kostenlos](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). (Issue #149)

## Durchlauf starten
1. Bei GitHub unter Actions „iPhone-Probe“ wählen, „Run workflow“, Branch `develop`. Oder im Terminal:

   ```bash
   gh api -X POST repos/EliasPohl/du-du/actions/workflows/iphone-probe.yml/dispatches -f ref=develop
   ```

   Voreingestellt ist `klickweg`: jede Seite einmal, auf drei Geräten. Mit `-f 'inputs[wege]=dauerlauf'` wechseln Reiter und Farben über 200-mal,
   so findet man Fehler, die nur manchmal auftreten. Einzelne Wege gehen auch (`-f 'inputs[wege]=dauerlauf/3-wischen.yaml'`), und mit
   `-f 'inputs[geraet]=iPad (A16)'` nur ein Gerät.
2. Der Bau dauert beim ersten Mal rund 25 Minuten, danach rund 12. Er merkt sich den nativen Teil, bis sich Pakete, eigene Bausteine (`modules/`, `plugins/`), `app.json` oder `assets/` ändern.
3. Das Durchklicken dauert je Gerät 12 bis 30 Minuten, der ganze Dauerlauf gut eine Stunde. Bilder und Protokolle hängen unten auf der Seite des Laufs als
   „Artifacts“. Auf einem Arbeitsbranch legt der letzte Teil sie zusätzlich in den Ordner `iphone-ergebnis/`, weil Agenten in der Cloud an
   „Artifacts“ nicht herankommen. Vor dem Pull Request löschen.

**Kein Mac frei:** Die Geräte kommen nacheinander dran (`max-parallel: 1`), weil zwei Macs auf einmal selten frei sind. Bekommt ein Teil 15 Minuten lang keinen Mac, bricht GitHub ihn ab
([Erfahrungen](https://devactivity.com/insights/overcoming-github-actions-macos-arm64-capacity-bottlenecks/)). Dann „Re-run failed jobs“, am besten eine Stunde später. Die gebaute App liegt einen Tag bereit.

## Was wo steht
| Datei | Inhalt |
|---|---|
| `.github/workflows/iphone-probe.yml` | baut die App für den Simulator und startet drei Geräte: iPhone 17, iPhone SE (kleinster Bildschirm), iPad (A16) |
| `tools/iphone/probe.sh` | legt ein frisches Gerät auf Deutsch an, installiert, klickt durch, sammelt Bilder und Absturzberichte |
| `tools/iphone/klickweg/` | der Klickweg für [Maestro](https://docs.maestro.dev/): 1 bis 9 die App, 10 das iPad quer, 11 die Web-Version in Safari |
| `tools/iphone/dauerlauf/` | 1 wechselt immer wieder die Reiter und zählt leere Seiten, 2 wechselt zwischen Hell und Dunkel, 3 startet die App 40-mal neu und wischt jedes Mal von „Lesen“ zu „Wörter“ |
| `tools/iphone/vorlesen/` | prüft das Vorlesen für Blinde: `seiten.txt` nennt die Seiten und was dort angetippt wird, `Vorlesen.swift` ist die Prüfung |
| `tools/iphone/safari.mjs`, `safari.sh` | öffnen die Web-Version in echtem Safari, auf dem Mac und auf einem nachgebauten iPhone mit älterem iOS. Start mit `-f 'inputs[wege]=web'`, nur die Macs mit `web-mac` (wenige Minuten) |
| `tools/iphone/uhr.py` | misst nach jedem Lauf auf jedem Bild, ob man Uhr und Akku oben lesen kann. Die Liste steht in `uhr.txt` |

Maestro liest, was auch VoiceOver liest. Ein Text im Klickweg muss die ganze Beschriftung treffen, sonst findet er nichts. Hinter der Tastatur
gilt ein Knopf trotzdem als sichtbar, darum immer das Bild ansehen.

`e2e/iphone-klickweg.spec.ts` geht denselben Weg bei jeder Prüfung im Browser. Ändert sich ein Text, den er antippt, wird der Test rot, und
nicht erst der Lauf auf dem Mac nach einer Dreiviertelstunde. Was es nur auf dem iPhone gibt, steht im Klickweg unter `platform: iOS`.

## Was der Simulator gezeigt hat (30. und 31.12.2026, iOS 26.5)
Zwölf Läufe auf iPhone 17, iPhone SE (3. Generation) und iPad (A16). Bilder in den Commits der Pull Requests zu Issue #149 und #157.

| Stelle | Ergebnis |
|---|---|
| Start und Aufbau | startet ohne Absturz, Kopfzeile, Ränder und untere Leiste sitzen, auf dem iPad auch quer |
| Vorlesen | spielt ab, die Markierung wandert Wort für Wort mit. Gehört hat es niemand |
| Wort-Fenster, Strichfolge, Wiederholen, Schreiben | wie auf Android |
| Verweise (`dudu://…`) | öffnen die richtige Seite, auch wenn die App vorher zu war |
| Fragen nach Mikrofon und Mitteilungen | kommen auf Deutsch, mit unserem Grund darunter |
| Nachsprechen | Dem Simulator fehlt die Spracherkennung. Die App zeigt den Weg zur Diktierfunktion |
| Tastatur | lässt sich nach unten wegschieben. Vorher kam man nicht mehr an die untere Leiste |
| Suchen | Im zweiten Durchlauf kam auf dem iPad von „mao“ nur „m“ an. Seit das Feld seinen Text selbst behält, kommt jeder schnell getippte Buchstabe an |
| Zurück zu „Lesen“ | Auf dem iPhone 17 blieb die Seite nach etwa jedem fünften Wechsel von „Ich“ leer. Seit ein Tipp auf die Leiste springt, statt zu gleiten, in 702 Wechseln auf drei Geräten kein einziges Mal |
| Feedback | Beide Knöpfe sind mit offener Tastatur erreichbar, „Teilen“ öffnet das Blatt des iPhones |
| Erinnerung | Das iPhone fragt um Erlaubnis. Danach steht sofort „Erinnerung ist an“ da, und die Uhrzeit lässt sich wählen. Nach einem Wechsel nach Shanghai stehen alle Termine auf derselben Uhrzeit dort, auch ohne die App zu öffnen (02.01.2027) |
| Web-Version in Safari | läuft auf allen drei Geräten, Vorlesen auch. Einmal blieb die Seite weiß, vermutlich weil sie ohne Ende auf ihre Schriften wartete. Das ist behoben (Issue #156), im letzten Lauf kam sie auf allen drei Geräten sofort |
| Web-Version in älterem Safari | Nachgebautes iPhone 16 Pro mit iOS 18.5 (02.01.2027, Issue #213): Vorlesen läuft bis zum letzten Satz, die Markierung wandert mit, das Wort-Fenster geht auf. Die Fassung davor konnte das dort auch schon |
| Uhr und Akku im Dunkeln | waren nach „Dunkel“ auf vier von acht Geräten schwarz und kaum zu lesen. Seit jeder Bildschirm die Farbe selbst nennt, sind sie auf 639 von 640 Bildern gut lesbar (Issue #157). Auf dem einen blendete die Leiste wohl noch um, seitdem wartet der Klickweg vor diesem Bild zwei Sekunden |
| Wischen zwischen den Reitern | Das erste Wischen nach dem Start ging in 77 von 120 Fällen schief: Es landete zwei Seiten weiter oder blieb dazwischen stehen. Mit dem eigenen Umblätterer (`src/ui/scroll-pager.tsx`) kam es auf allen drei Geräten jedes Mal an, in 120 von 120 Fällen (Issue #161). Drei Wischer ohne Pause: Auf dem iPhone SE zählte in 90 Zügen einer nicht, weil die Seite vom vorigen noch rollte. So verhält sich jede Seite, die unter iOS blättert |

## Vorlesen für Blinde (VoiceOver), Issue #173
Gestartet wird es wie der Durchlauf, mit `-f 'inputs[wege]=vorlesen'` und am besten nur einem Gerät (`-f 'inputs[geraet]=iPhone 17'`). Auf
jeder Seite sucht [Apples Prüfung](https://developer.apple.com/documentation/accessibility/performing-accessibility-audits-for-your-app) nach
Fehlern, danach wird notiert, was VoiceOver dort vorfindet. Alles steht in `vorlesen.txt`:

| Zeile | Bedeutung |
|---|---|
| `TIPP` | was angetippt wurde und ob es zu finden war |
| `FUND` | ein Fehler, den Apples Prüfung meldet |
| `LIEST` | ein Element in der Reihenfolge des Aufbaus: Art (48 Text, 9 Knopf, 1 Gruppe), Beschriftung, Wert, Lage |
| `ABBRUCH` | die Prüfung selbst ging nicht |

- **Ergebnis vom 1.1.2027 (iPhone 17, iOS 26.5):** 20 Seiten, kein echter Fehler. Jeder Knopf hat einen Namen, jedes Wort in der Liste nennt Zeichen,
  Pinyin und Bedeutung, und der Stern daneben ist ein eigener Knopf.
- **Kein Fehler:** „Hit area is too small“ bei „Tagesziel“, „Wort 1 von 6“ oder „Satz 1 von 7“. Das sind Fortschrittsbalken, auf die niemand tippt.
- **Was fehlt:** Gesprochen hat VoiceOver dabei nicht, im Simulator gibt es das nicht. Ob sich die App mit Wischen flüssig bedienen lässt, zeigt nur
  ein echtes iPhone.

## Was nur ein echtes iPhone zeigt
Klang, Mikrofon, Spracherkennung, Stummschalter und Vibration. Die Spracherkennung meldet sich im Simulator von iOS 26.4 und 26.5 oft als nicht
vorhanden, das ist ein [bekannter Fehler](https://developer.apple.com/forums/thread/840302).
