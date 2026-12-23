---
stand: 2026-12-23
sicherheit: belegt
---

# Entscheidungen

Neueste oben. Format: Datum · Entscheidung · Warum · Status · Verweis.

| Datum | Entscheidung | Warum | Status | Verweis |
|---|---|---|---|---|
| 23.12.2026 | Eigenes Thema „Sagen & Fabeln“ nur für Geschichten (`STORY_THEMES` in `src/lib/data.ts`), Texte ohne Serie (`series` leer), Titel ist die bekannte Redewendung (z. B. 井底之蛙). Alte Stoffe selbst nacherzählt, keine modernen Fassungen übernommen | Vater liest solche Geschichten bei seiner Lehrerin; die Stoffe sind gemeinfrei, Nacherzählungen anderer nicht; Wortliste und Schreiben bleiben ohne leeres Thema | angenommen | Issue #118 |
| 23.12.2026 | Lerntag zählt ab einer Minute Übungszeit oder einer Übung (Karte, Satz, Zeichen); Stern weg entfernt nur Karten, die der Stern angelegt hat; Suche in „Wörter“ über alle Stufen | Gesamt-Review: Nachsehen für zwei Sekunden war ein Lerntag, Stern weg löschte Fortschritt | angenommen | Issue #115 |
| 23.12.2026 | „Zufällig“ zieht bei jedem Antippen eine andere Geschichte (`shuffleText`: Ungelesene zuerst, keine Wiederholung, bis alle dran waren). Ohne Antippen bleibt der Tagesvorschlag fest, ist aber echt zufällig: Vorrang der Serie in `pickNextText` entfernt | Elias: beim erneuten Wählen kam nichts Neues, weil der Vorschlag je Tag fest war und immer die erste ungelesene Serien-Geschichte nahm (alle 180 Texte tragen `series: wang`) | angenommen | `src/lib/textbank.ts` |
| 23.12.2026 | Nachsprechen: Prozentzahl unter jedem Zeichen in vier groben Stufen (100, 50, 25, 0), Farben Grün, Gelb, Rot bleiben, Legende entfällt; Gesamtwert ist der Durchschnitt | Wunsch Elias; die Spracherkennung liefert nur erkannten Text, feinere Zahlen wären erfunden | angenommen | ADR 0003 (Nachtrag 23.12.), Issue #111 |
| 19.12.2026 | Sätze 12 kbit/s, langsame Dateien 10 kbit/s, beide mit 60-ms-Opus-Paketen; APK-Budget 110 → 100 MB | Elias: komprimieren; gemessen gleich deutlich und weiter Breitband, 13 MB weniger | angenommen | ADR 0005 (Nachtrag 19.12.) |
| 18.12.2026 | Unter „Ich“: Haptik nur bei Erfolgen (nicht bei jedem Antippen), Drücken nur leichte Tönung ohne Schrumpfen, Auswahl gleitet 200 ms ohne Feder und sofort (Änderung 40 ms später), ganzer Verlauf als eigene Seite `/verlauf`, Hell/Dunkel/Wie Handy wählbar (`settings.appearance`, nativ per `Appearance.setColorScheme`) | Feedback Elias: Stufenwahl verzögert, Balken springt zu stark, Vibrieren komisch, Verlauf springt; Wunsch Hell/Dunkel | angenommen | `src/ui/kit.tsx`, `src/app/verlauf.tsx` |
| 18.12.2026 | „Langsam“ als vorab gedehnte Aufnahme (Rubber Band, Tempo 0,7, je Text eine Datei) statt Dehnen beim Abspielen; APK-Budget 80 → 110 MB. Vorlesen-Knopf in der Lektion nur als Symbol | Elias: langsame Stimmen „leggen“, Knöpfe unten „verbuggt“; Android dehnt live mit Sonic hörbar stockend; wechselnde Beschriftung ließ „Nachsprechen“ schrumpfen | angenommen | ADR 0005 (Nachtrag 18.12.) |
| 18.12.2026 | Lange Wortlisten wie große Apps: von selbst nachladen beim Scrollen (kein „Mehr zeigen“), Pfeil „Nach oben“ ab 1,5 Bildschirmen (`ToTop` in `kit.tsx`), aktiven Tab nochmal antippen = nach oben (`useScrollToTop`); A–Z und Mehr/Weniger-Knöpfe verworfen | Elias: „simpel, geil und effizient“, „schau, wie große Apps das lösen“; Instagram, Spotify, Google Play, iOS machen es so | angenommen | Issue #101 |
| 18.12.2026 | Tägliche Erinnerung mit `expo-notifications`, nur lokal: aus, bis man sie einschaltet; Erlaubnis erst beim Einschalten; einzelne Termine für 7 Tage, heute keine nach dem Lernen, ungefähre Uhrzeit ohne Genau-Wecker-Recht | Elias per Karte; Duolingo-Regel „protect the channel“; kein Push-Server, keine Daten nach außen | angenommen | `src/lib/reminder.ts`, [Recherche](recherchen/2026-12-18-best-practices.md) |
| 18.12.2026 | Abstürze eines Bildschirms fängt eine Fehlerseite ab (Expo Router `ErrorBoundary`); weitergeben nur per Teilen-Menü, keine Absturzberichte an Dienste wie Sentry | Expo-Empfehlung; kein Tracking, alles bleibt auf dem Gerät | angenommen | Issue #97, `src/ui/error-screen.tsx` |
| 18.12.2026 | Wortlisten in „Wörter“ und „Schreiben“ alphabetisch nach Pinyin, Silbe für Silbe (Buchstaben, dann Ton, ü hinter u); Suche bleibt nach Treffergüte | Feedback #95; so ordnen Xinhua und Pleco, gleiche Silben stehen beieinander | angenommen | Issue #95, `src/lib/order.ts` |
| 18.12.2026 | Bildschirm beim Vorlesen und Zuhören anhalten mit `expo-keep-awake` (direkte Abhängigkeit, war schon Teil von `expo`) | Du Chinese und Musik-Apps tun es; Fingerabdruck der APK bleibt gleich (geprüft mit `@expo/fingerprint`), kommt also per Update; keine Berechtigung nötig | angenommen | Issue #93, `src/ui/keep-awake.ts` |
| 16.12.2026 | Web-Vorschau auf GitHub Pages (PWA) für iPhone-Tester; Feedback nur per Teilen oder vorausgefülltem Issue-Link, kein Server, kein Schlüssel | kostenlos, ohne Apple-Konto; keine Geheimnisse im Client, nichts geht ohne Antippen raus | angenommen | Issue #44, `tools/web-pages.mjs` |
| 15.12.2026 | Release nach `main` als Release-Commit aus Positivliste, nicht per Merge | `main` enthält nur das Produkt | angenommen | [AGENTS.md](../AGENTS.md#git-und-pull-requests) |
| 15.12.2026 | Repo öffentlich unter EliasPohl/du-du, MIT | Open Source gewünscht, Actions kostenlos | angenommen | [README](../README.md) |
| 15.12.2026 | Deutsche Bedeutungen aus HanDeDict (CC BY-SA 2.0), Englisch als Rückfall | Vater liest Deutsch | angenommen | [ADR 0002](../docs/adr/0002-inhalte-vorab-gebaut.md) |
| 15.12.2026 | Texte als Serie „Familie Wang“, je Text ≥ 90 % bekannte Wörter | Wiedererkennung motiviert, verständlicher Input | angenommen | [ADR 0002](../docs/adr/0002-inhalte-vorab-gebaut.md) |
| 15.12.2026 | Themenfelder per Schlüsselwort-Regeln auf englischen Bedeutungen | schnell, nachvollziehbar, später verfeinerbar | angenommen | `tools/themes.mjs` |
| 15.12.2026 | Name „Dúdu“ (读读, „ein bisschen lesen“) | kurz, passt zum Kern Lesen | angenommen | – |
| 15.12.2026 | Icon A: rotes Siegel mit 读 | Elias' Wahl | angenommen | [ADR 0004](../docs/adr/0004-gestaltung.md) |
| 15.12.2026 | Kein Play Store vorerst: APK + EAS Update | erst wenn es wirklich gut ist | angenommen | [ADR 0001](../docs/adr/0001-expo-und-apk.md) |
| 16.12.2026 | Strichfolge mit Make-Me-a-Hanzi-Daten, nur Zeichen der App in 32 Dateien, ClipPath-Animation wie hanzi-writer | Best Practice (Pleco, Skritter, HelloChinese), offline, leicht für schwache Handys | angenommen | [ADR 0006](../docs/adr/0006-strichfolge.md) |
| 16.12.2026 | Zwischen den Tabs wischen mit Expo Routers TopTabs (pager-view), Leiste unten, im Browser aus; `runtimeVersion` per `fingerprint` | Elias-Wunsch; Seite folgt dem Finger; OTA erreicht nur passende APKs | angenommen | [ADR 0007](../docs/adr/0007-tabs-wischen.md) |
| 15.12.2026 | Kein Login, alle Daten auf dem Gerät | einfach, privat; Login evtl. später | angenommen | [ADR 0001](../docs/adr/0001-expo-und-apk.md) |
| 15.12.2026 | FSRS-6 mit zwei Knöpfen, Bewertung pro Silbe ohne Rot | Lerneffekt, Wohlfühlfaktor | angenommen | [ADR 0003](../docs/adr/0003-lernlogik.md) |
| 16.12.2026 | Schrift Figtree, Symbole Material Community Icons, Mikrofon antippen statt halten | ruhig, gut lesbar, Android-typisch; Halten ist für Ältere schwer | angenommen | [ADR 0004](../docs/adr/0004-gestaltung.md) |
| 16.12.2026 | Song-Schrift für Zeichen, Siegel als Fortschritt, Stempel beim Abschluss | Charakter aus der Sache statt Baukasten-Look | angenommen | [ADR 0004](../docs/adr/0004-gestaltung.md) |
| 16.12.2026 | Flächen statt Ränder, flache Knöpfe, Filter in Tusche, gleitende Auswahl | Material 3, ruhiger, weniger Baukasten-Look | angenommen | [ADR 0004](../docs/adr/0004-gestaltung.md) |
| 16.12.2026 | Vorlese-Stimme als mitgelieferte Aufnahmen (Kokoro, Stimme 57), Handy-Stimme nur als Rückfall | natürlich, gleich auf jedem Gerät, offline, kostenlos | angenommen | [ADR 0005](../docs/adr/0005-vorlese-stimme.md) |
| 16.12.2026 | Zweite Stimme (Mann, 60) zur Wahl, Audio als Opus | Wunsch Elias; Opus halbiert die Größe | angenommen | [ADR 0005](../docs/adr/0005-vorlese-stimme.md) |
| 16.12.2026 | APK nur mit ARM-Bibliotheken (armeabi-v7a, arm64-v8a), gepackt (`useLegacyPackaging`) | 112 MB, davon 53 MB nur für Emulatoren; ohne Play Store gibt es keine Aufteilung je Gerät | angenommen | [ADR 0001](../docs/adr/0001-expo-und-apk.md) |
