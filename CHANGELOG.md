# Änderungen

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/). Gruppen: Neu, Geändert, Behoben, Entfernt
(für Anwender sichtbar) und Intern. Versionsnummern vergibt Elias beim Release.

## Unveröffentlicht

### Neu
- **Dúdu am Laptop:** Unter eliaspohl.github.io/du-du passt sich die Web-Version jetzt an breite Bildschirme an: Menü links, zwei Spalten, die Erklärung eines Worts steht neben der Geschichte, das Schreibfeld ist groß genug für die Maus. Vorlesen, Nachsprechen und Wiederholen gehen auch mit der Tastatur, und in Chrome kannst du dich nach dem Nachsprechen selbst anhören. (ADR 0009)
- **Download-Seite mit QR-Code:** Unter eliaspohl.github.io/du-du/app/ gibt es einen Knopf, der immer die neueste Android-App lädt, mit kurzer Anleitung zum Installieren. Die Adresse bleibt gleich und eignet sich darum für einen gedruckten QR-Code.
- **Sagen & Fabeln:** Neues Thema beim Lesen mit 15 kurzen chinesischen Geschichten für HSK 2 bis 5, darunter der Frosch im Brunnen, der Alte, der Berge versetzte, die Frau im Mond und Mulan. Alle selbst nacherzählt, mit Quiz, Aufnahmen in beiden Stimmen und Mitlesen; bei Redewendungen erklärt die Geschichte, was man damit heute meint.
- **Hell oder dunkel wählen:** Unter „Ich“ → „Aussehen“ stellst du ein, ob Dúdu hell, dunkel oder automatisch wie das Handy aussieht. Die Schriftgröße steht jetzt auch dort.
- **Lange Listen wie in großen Apps:** In „Schreiben“ kommen beim Scrollen von selbst weitere Wörter dazu, „Mehr zeigen“ ist weg. In langen Listen erscheint unten rechts ein Pfeil nach oben, und ein zweites Antippen des Tabs „Wörter“ oder „Schreiben“ springt ebenfalls nach oben. „Deine Wörter“ lässt sich auf- und wieder zuklappen.
- **Tägliche Erinnerung:** Unter „Ich“ lässt sich eine Erinnerung einschalten, um 8, 12, 18 oder 20 Uhr. Höchstens eine am Tag, und keine, wenn du an dem Tag schon gelernt hast. Alles bleibt auf dem Handy. Braucht die neue APK.
- **Freundliche Fehlerseite:** Hakt ein Bildschirm, erscheint statt eines leeren Bildschirms eine Seite mit „Neu starten“, die zur Startseite zurückführt. Der Fortschritt bleibt erhalten, und „Fehler weitergeben“ schickt den Fehler auf Wunsch per Nachricht.
- **Bildschirm bleibt an beim Vorlesen:** Solange eine Geschichte vorgelesen wird oder das Mikrofon zuhört, geht der Bildschirm nicht mehr aus. Danach gilt wieder die normale Zeit des Handys.
- **Noch einmal anhören beim Wiederholen:** Nach dem Aufdecken steht ein Lautsprecher neben dem Pinyin, damit du das Wort so oft hören kannst, wie du willst.
- **Geschichte direkt wählen:** Auf der Startseite unter „Thema: zufällig“ zeigt ein Thema seine Geschichten. Eine antippen öffnet sie sofort, oder „Zufällig aus diesem Thema“.
- **Suche, die Tippfehler verzeiht:** In „Wörter“ und „Schreiben“ findest du Wörter über Zeichen, Pinyin (mit oder ohne Töne) oder Deutsch, auch mit einem falschen Buchstaben („Kaze“ findet 猫).
- **Schreiben nach Thema:** Im Tab „Schreiben“ wählst du Stufe und Thema oder suchst ein Wort in allen Stufen.
- **Tab „Schreiben“:** Die Schreib-Übung hat jetzt einen eigenen Tab unten (写). Dort startest du eine Übungsrunde oder tippst ein Wort an: deine Wörter aus den Geschichten oder alle Wörter einer HSK-Stufe. Geschriebene Wörter haben ein Häkchen.
- **Zeichen schreiben:** Neue Übung neben Lesen, Nachsprechen und Wiederholen. Du schreibst jedes Zeichen Strich für Strich mit Stift oder Finger nach, die App prüft Reihenfolge und Richtung sofort und hilft nach zwei Fehlversuchen. Mit Vorlage oder aus dem Kopf, „Vorführen“ zeigt die Strichfolge. Start über „Zeichen schreiben“ auf der Startseite oder „Schreiben üben“ im Wort-Fenster. (ADR 0008)
- **30 Texte je Stufe:** 60 neue Geschichten, jetzt 180 statt 120. Unter anderem Xiaoyues Sparplan, Mama lernt mit vierzig schwimmen, Papa im Ruhestand, Sonnenaufgang auf dem Huangshan, Opas alte Straße auf einem Museumsfoto, Mama spielt wieder Klavier, Schach mit Opa Li im Altenheim, Marks Redewettbewerb, das Drachenbootfest, KI im Büro, ein Aufzug für das alte Haus, Omas Haushaltsbuch und Zelten mit der Familie. Alle mit Quiz, Aufnahmen in beiden Stimmen und Mitlesen.
- **Jedes Wort mit Aufnahme:** Alle 5.363 Wörter der HSK-Liste haben jetzt eine eigene Aufnahme in beiden Stimmen, nicht nur die Wörter aus den Texten. Antippen in der Wortliste oder beim Wiederholen spielt sie ab, auch auf Handys ohne chinesische Systemstimme. (ADR 0005)
- **20 Texte für HSK 6:** Geschichten der Familie Wang, unter anderem Opas Familienchronik, Wang Mings Firmengründung, Xiaoyues Prüfungsdruck, Opas 80. Geburtstag, ein Jahr als Lehrerin in den Bergen, Marks Hochzeit, der Schnellzug, Lärm beim Nachbarn und ein Marathon. Mit Quiz und Aufnahmen in beiden Stimmen.
- **Lernstand der Wörter:** Unter „Wörter“ siehst du für jede HSK-Stufe, wie viele Wörter sicher sitzen, am Lernen sind und noch offen. Ein Antippen zeigt genau diese Wörter. Unter „Stand“ gibt es den Wortschatz je Stufe und einen Verlauf, welche Wörter du an welchem Tag geübt hast.
- **Zwischen den Tabs wischen:** Lesen, Wörter und Stand wechselst du jetzt auch mit einem Wisch zur Seite. Die Markierung in der Leiste wandert mit. Im Browser bleibt es beim Antippen. Braucht die neue APK. (ADR 0007)
- **Feedback geben:** Unter „Stand“ → „Feedback geben“ schreibst oder diktierst du, was dir auffällt, und schickst es per Nachricht oder direkt als Eintrag ins Projekt. Nichts wird ohne Antippen gesendet.
- **Web-Version fürs iPhone:** Dúdu läuft auch im Browser unter eliaspohl.github.io/du-du und lässt sich in Safari zum Home-Bildschirm hinzufügen. Dort gibt es oben rechts einen Feedback-Knopf.
- **Mitlesen:** Beim Vorlesen leuchtet das Wort auf, das gerade gesprochen wird, und die Lektion scrollt mit. Funktioniert mit beiden Stimmen, normal und langsam.
- **Nachsprechen vor und zurück:** Neben „Nächster Satz“ gibt es jetzt „Zurück“ zum vorigen Satz.
- **Ruhigere Wortliste:** HSK-Stufe in einer Zeile (1 bis 6), Themen in einem Auswahlfenster mit Symbolen und Anzahl der Wörter statt einer langen Zeile zum Wischen.
- **Wörter nach dem Siegel:** Wer eine Geschichte abschließt, findet ihre neuen Wörter sofort in der Wiederholung, mit Knopf „Wörter jetzt wiederholen“.
- **Wiederholen vor und zurück:** Pfeile oben springen zum vorigen oder nächsten Wort. Übersprungene Wörter kommen beim nächsten Mal wieder.
- **Kurze Einführung:** Nach der Stufenwahl zeigen fünf Seiten, wie Lesen, Hören, Nachsprechen, Schreiben und Wiederholen funktionieren. Überspringbar und unter „Stand“ → „Einführung ansehen“ jederzeit wieder aufrufbar.
- **Strichfolge:** Tippst du auf ein Wort, zeichnet sich jedes Schriftzeichen Strich für Strich in der richtigen Reihenfolge, mit Anzahl der Striche und Knopf zum Wiederholen. Auch in der Wortliste öffnet ein Tippen jetzt das Wort-Fenster. Funktioniert ohne Internet. (ADR 0006)
- **Stimme wählen:** In den Einstellungen gibt es jetzt eine Frauen- und eine Männerstimme. Beim Wechseln hörst du gleich eine Probe. (ADR 0005)
- **Lesen nach Stufe:** HSK-Stufe wählen, passender Text der Serie „Familie Wang“, Pinyin in drei Stufen, Vorlesen langsam oder normal, Wort antippen für Bedeutung. (ADR 0002)
- **Nachsprechen:** Satz sprechen, Bewertung pro Silbe mit freundlicher Rückmeldung, eigene Aufnahme anhören, kleines Quiz am Ende. (ADR 0003)
- **Wörter:** 5.363 HSK-Wörter mit deutscher Bedeutung, nach Stufe und 14 Themen, Suche und Merken.
- **Wiederholen:** gemerkte Wörter mit zwei Knöpfen, geplant nach FSRS. (ADR 0003)
- **Icon und Startbildschirm:** rotes Siegel mit 读. (ADR 0004)

### Geändert
- **Download-Seite am Computer:** Wer die Adresse vom QR-Code am Computer öffnet, bekommt zuerst den Knopf zur Web-Version, darunter die Android-App.
- **Kleinere App:** Der Download ist rund 12 MB kleiner, die Aufnahmen klingen unverändert. Dafür läuft die App nur noch auf Handys mit 64-Bit, das sind praktisch alle der letzten Jahre. (ADR 0001)
- **Suche in allen Stufen:** Die Suche in „Wörter“ findet jetzt Wörter jeder HSK-Stufe, wie schon in „Schreiben“.
- **Wiederholen in Runden:** Warten nach 20 Karten noch weitere Wörter, bietet die App „Noch eine Runde“ an.
- **Aussprache in Prozent:** Beim Nachsprechen steht jetzt unter jedem Zeichen, wie gut es getroffen wurde, in Grün, Gelb oder Rot. Die Legende mit den farbigen Punkten ist weg. (ADR 0003)
- **Ruhiger und schneller unter „Ich“:** Beim Wählen von HSK-Stufe, Tagesziel und anderen Einstellungen springt die Markierung sofort und gleitet kurz ohne Nachfedern. Knöpfe vibrieren beim Antippen nicht mehr und tönen nur noch leicht, ohne zu schrumpfen; Vibration gibt es nur noch bei Erfolgen. Der Verlauf zeigt die letzten zwei Tage, alles Weitere steht unter „Ganzer Verlauf“ auf einer eigenen Seite, statt dass die Seite auf- und zuspringt.
- **Langsames Vorlesen ganz sauber:** Bei „Langsam“ spricht die Stimme jetzt selbst langsam, statt dass eine normale Aufnahme gedehnt wird. Dadurch gibt es keine Dehn-Geräusche mehr, und der Satzanfang ist sanft verlangsamt. Das Mitlesen hat eigene Zeitmarken. „Sehr langsam“ wird nur noch leicht zusätzlich verlangsamt, damit es sauber bleibt. (ADR 0005)
- **Kleinere App:** Alle Satzaufnahmen sind platzsparender gespeichert, bei gleicher Verständlichkeit. Die App ist dadurch rund 13 MB kleiner als die Version mit den neuen langsamen Aufnahmen. (ADR 0005)
- **Ruhigere Knöpfe in der Lektion:** Vorlesen ist unten nur noch ein Symbol (Abspielen, Pause, Stopp), „Nachsprechen“ hat dadurch immer Platz und behält seine volle Schriftgröße.
- **Wörter alphabetisch:** In „Wörter“ und „Schreiben“ stehen die Wörter jetzt nach Pinyin sortiert wie im Wörterbuch (erst die Silbe, dann der Ton), statt nach Häufigkeit. Die Suche zeigt weiter die besten Treffer zuerst.
- **Übersetzung je Satz per Symbol:** In der Lektion klappt ein kleines Übersetzen-Symbol neben dem Lautsprecher die deutsche Übersetzung direkt unter dem Satz auf und wieder zu. Die Zeile „Übersetzung zeigen“ unter jedem Satz fällt weg, der Text wirkt ruhiger.
- **Keine Nullen unter „Ich“:** Am Anfang steht statt „0 Tage in Folge, 0 Siegel, 0 Wörter sicher“ ein kurzer, ermutigender Satz. Die Zahlen erscheinen, sobald es etwas zu zählen gibt.
- **Tab „Ich“ statt „Stand“:** Fortschritt und Einstellungen heißen jetzt „Ich“ (passend zum Zeichen 我).
- **Kürzere Texte:** Hinweise in der App gekürzt, z. B. „Rot unterstrichen = neues Wort“. „Thema: egal“ heißt „Thema: zufällig“, Themen zeigen „3 Geschichten“ oder „2 von 3 gelesen“ statt „3 von 3 neu“.
- **Verlauf kompakt:** Unter „Ich“ zeigt der Verlauf erst zwei Tage, „Mehr zeigen“ klappt bis zu sieben auf.
- **Wischen auch im Browser:** Auf Handy und Tablet wechselst du auch in der Web-Version mit einem Wisch zwischen den Tabs.
- **Schöneres Mitlesen:** Das gesprochene Wort bekommt eine weiche hellrote Fläche, Zeichen und Pinyin werden rot, mit sanftem Übergang. Der aktuelle Satz ist nur leicht heller abgesetzt.
- **Neue Wörter erklärt:** Über dem Text steht, was die rote Linie bedeutet („neu für dich, antippen zeigt die Bedeutung“). Die Linie ist jetzt fein statt dick (Android zeichnete die gepunktete Linie als dicke rote Linie).
- **Siegel nur nach dem Nachsprechen:** Das Siegel einer Geschichte gibt es erst, wenn jeder Satz einmal nachgesprochen wurde, egal wie gut. Fehlt ein Satz, zeigt die App, welcher, und führt direkt hin. Ohne Spracherkennung auf dem Handy reicht wie bisher das Lesen.
- **Große Bildschirme:** Auf Tablets, quer gehaltenen Handys und im Browser bleibt der Inhalt eine ruhige Spalte in der Mitte, statt sich über die ganze Breite zu ziehen.
- **Themen als Kacheln:** Die Wortliste beginnt mit einer Übersicht aller Themen als Kacheln mit Symbol, Wortzahl und Fortschrittsbalken. Antippen öffnet die Wörter des Themas, Zurück (auch die Android-Taste) führt zur Übersicht.
- **Dezenteres Drücken:** Knöpfe und Zeilen tönen sich beim Drücken nur leicht und geben kaum nach, statt deutlich zu schrumpfen und blass zu werden.
- **HSK 5:** 10 weitere Texte der Familie Wang (Café, Opa im Krankenhaus, Betrugsanruf, Umzug aufs Land, Fotografieren lernen, Neujahrsvorsätze, Weihnachten in Deutschland, Badminton, Heiratsantrag, Silvesteressen), jetzt 20 Texte, mit Quiz und Aufnahmen in beiden Stimmen.
- **HSK 4:** 10 neue Texte der Familie Wang (Pendeln, Paketdienst, Ferienjob, Zahnschmerzen, Opa im Bus, Zugtickets kaufen, verlorene Geldbörse, Mülltrennung, Oma lernt das Handy, Fremdenführer), jetzt 20 Texte, mit Quiz und Aufnahmen in beiden Stimmen.
- **HSK 3:** 10 neue Texte der Familie Wang (Schwimmen lernen, Handy kaputt, Peking-Oper, Oma tanzt, Marathon-Helfer, Kung-Fu, Verlaufen, Wettervorhersage, Hotpot, Wohnung mieten), jetzt 20 Texte, mit Quiz und Aufnahmen in beiden Stimmen.
- **Ruhigere Knöpfe:** Text-Knöpfe wie „Weiter“, „Nächster Satz“ oder „Los geht's“ kommen ohne Pfeil aus. Knöpfe nur mit Symbol bleiben.
- **Deutlicheres „Langsam“ und kleinere App:** Langsam spielt jetzt die normale Aufnahme langsamer ab, mit gleicher Tonhöhe. Das klingt deutlicher als die bisherige eigene langsame Aufnahme und spart rund 11 MB. Die Einstellung „Sehr / Mittel / Etwas“ wirkt wie bisher. (ADR 0005)
- **HSK 2:** 10 neue Texte der Familie Wang (Fahrradfahren lernen, Supermarkt, Kopfschmerzen, Zoo, Schnee, nach dem Weg fragen, Schulfest, Englischprüfung, Opa bleibt fit, Nachricht von Mark), jetzt 20 Texte, mit Quiz und Aufnahmen in beiden Stimmen.
- **HSK 1:** 10 neue Texte der Familie Wang (Bibliothek, Kino, Oma und Opa, Ballspielen, ein Sonntag, das neue Handy, Restaurant, die verschwundene Katze, Flughafen, Neujahr), jetzt 20 Texte, jeweils mit Quiz und Aufnahmen in beiden Stimmen.
- **HSK 5:** 10 neue Texte der Familie Wang (Kündigung, neue Nachbarn, Mondfest, Taifun, Kalligrafie, Allergie, Museum, Sofakauf, Papas Führerschein, Peking-Ente), jeweils mit Quiz und Aufnahmen in beiden Stimmen.
- **Deutlich kleinere App:** Die APK enthält nur noch, was echte Handys brauchen, und die Aufnahmen sind platzsparender gespeichert (Opus). Gemessen: 51 statt 112 MB.
- **Natürliche Vorlese-Stimme:** Alle Sätze und Wörter der Texte sind jetzt mit einer ruhigen, natürlichen Stimme aufgenommen, normal und langsam, und klingen auf jedem Handy gleich, auch ohne Internet. Schwierige Zeichen wie 种 oder 长 werden richtig gelesen. Wörter, die in keinem Text vorkommen, liest weiter die Stimme des Handys. (ADR 0005)
- **HSK 4:** 10 neue Texte der Familie Wang (Vorstellungsgespräch, Renovieren, Abnehmen, Klassentreffen, Schnellzug, Online-Shopping, Heimatbesuch, Gemüsegarten, Dolmetschen, Meeresfrüchte), jeweils mit Quiz.
- **Ruhigere, glattere Oberfläche:** Ränder um Karten, Chips und Felder ersetzt durch ruhige Flächen, flache Knöpfe ohne Unterkante, gewählte Filter dunkel statt rot, Auswahl gleitet sanft, Tab-Leiste mit weicher Markierung hinter dem Zeichen. Die Lektion hat eine einzeilige Leiste für Pinyin, Deutsch und Langsam. Die HSK-Stufe wählst du in einer Zeile, das Mikrofon ist ein voller roter Knopf. Dunkelmodus mit kräftigerem Rot.
- **Eigener Charakter: Lesepult und Siegel.** Schriftzeichen stehen jetzt überall in einer Song-Schrift wie in einem Buch. Jeder gelesene und nachgesprochene Text bekommt ein rotes Siegel mit seinem Zeichen. Auf der Startseite sammelst du sie im Siegelbuch und kannst jeden Text dort direkt öffnen. Am Ende einer Lektion wird das Siegel mit einem spürbaren Stempel aufs Papier gedrückt. Der Lesetext ist eine zusammenhängende Seite, der Einstieg begrüßt mit 你好 statt einer roten Fläche, und Etiketten in Großbuchstaben sind verschwunden.
- **Neue Oberfläche:** echte Symbole statt Emoji, eigene ruhige Schrift (Figtree), klare Startseite mit Tagesziel und einem großen Startknopf, Sätze als Karten mit eigenem Anhören-Knopf, Zurück-Knopf auf jeder Unterseite, Mikrofon zum Antippen statt Gedrückthalten, freundliche Leerzustände, durchdachter Dunkelmodus. Alle Knöpfe mindestens 48 dp groß, Texte mit ausreichendem Kontrast. Satzzeichen stehen nie mehr allein am Zeilenanfang.
- **Mehr Lesetexte:** 21 neue Texte, jetzt je 10 für HSK 1, 2 und 3 (dazu bei HSK 3: Fußball, Opas Geschichte, Jobsuche, Umwelt, Erkältung, Große Mauer, Hochzeit) (Schule, Wetter, Besuch, Essen, Zug, Krankheit, U-Bahn, Wandern, Arbeit, Hund, Bank, Jiaozi, Umzug).

### Behoben
- **Aufnahmen sammeln sich nicht mehr an:** Beim Nachsprechen blieb bisher jeder Versuch als Datei auf dem Handy liegen. Jetzt überschreibt jeder neue Versuch den vorigen, und die alten Dateien werden gelöscht.
- **Richtige Bedeutungen zuerst:** Rund 600 häufige Wörter zeigten zuerst eine seltene oder falsche Bedeutung, zum Beispiel 告诉 „rechtliche Schritte einleiten“ statt „sagen“ oder 和 „ein Antwortgedicht verfassen“ statt „und“. Auch Kürzel aus dem Wörterbuch wie „(P)“ und „Radikal Nr. 9“ sind weg.
- **Wortliste vollständig:** Wer im Browser gleich nach dem Öffnen einer Wortliste scrollte, sah manchmal nur die ersten 20 Wörter. Jetzt lädt der Rest zuverlässig nach.
- **Hinweise beim Nachsprechen im Browser:** Ist das Mikrofon gesperrt oder kann der Browser nicht zuhören, sagt Dúdu jetzt, was zu tun ist, statt auf Handy-Einstellungen zu verweisen oder still zu bleiben.
- **Jedes Wort hat eine Bedeutung:** 322 Wörter aus den Geschichten (zum Beispiel 火车站, 面条, 迷路) zeigten beim Antippen nur einen Strich. Jetzt steht dort die deutsche Bedeutung, auch beim Wiederholen, und die Wörter erscheinen in „Meine“.
- **Zahlen sind keine neuen Wörter:** 五十 oder 每天 werden in höheren Stufen nicht mehr als neu unterstrichen oder abgefragt.
- **Wort-Fenster bei großer Schrift:** Lange Wörter zerfielen auf kleinen Handys in einzelne Buchstaben. Das Fenster passt sich an und lässt sich scrollen.
- **Quiz verrät sich nicht mehr:** Die richtige Antwort stand meist an erster Stelle, jetzt sind die Antworten gemischt.
- **Lernzeit stimmt:** Es zählt nur die Zeit, in der du wirklich übst, auch beim Schreiben und Wiederholen. Gesperrtes Handy und kurzes Nachsehen zählen nicht.
- **Neuer Tag, neue Startseite:** Bleibt die App über Nacht offen, zeigt sie am Morgen den neuen Tag. Die Erinnerung bleibt still, wenn du schon gelernt hast.
- **Nachsprechen genauer:** Zahlen werden richtig erkannt, Weiterblättern während der Aufnahme bewertet nicht mehr den falschen Satz, eigene Aufnahme und Vorbild laufen nicht mehr gleichzeitig. Fehlt noch ein Satz, geht es direkt dorthin und danach zum Quiz.
- **„Langsam“ wirkt sofort:** Umschalten während des Vorlesens gilt gleich für den laufenden Satz.
- **Stern weg löscht keinen Fortschritt:** Wörter aus einer Geschichte behalten ihren Lernstand.
- **Kleine Korrekturen:** „1 Tag“ statt „1 Tage“, Einführung auf Tablets vollständig, Satzzeichen nicht mehr allein am Zeilenanfang, Feedback-Knopf der Web-Version verdeckt nichts mehr.
- **„Zufällig“ bringt immer eine neue Geschichte:** Jedes Antippen von „Zufällig“ zeigt auf der Startseite eine andere Geschichte, auch wenn es schon gewählt war. Erst wenn alle dran waren, wiederholt sich eine. Gilt auch für „Zufällig aus diesem Thema“. Auch der Vorschlag des Tages ist jetzt wirklich zufällig statt immer die erste ungelesene Geschichte.
- **Erinnerung zuverlässiger:** Beim Einschalten der täglichen Erinnerung kommt sofort eine Bestätigung aufs Handy. So siehst du gleich, ob Benachrichtigungen ankommen. Außerdem legt die App den Benachrichtigungs-Kanal jetzt vor jeder Planung an, damit Android keine Erinnerung still verwirft.
- **Vorlesen in älterem Safari:** Kann der Browser die Aufnahmen nicht abspielen, liest wieder die Gerätestimme vor, statt still zu bleiben. Die Prüfung war bei der Wort-Sammeldatei verloren gegangen.
- **Vorlesen stoppen:** Wer in der kurzen Pause zwischen zwei Sätzen auf „Pause“ tippte, bekam danach trotzdem den nächsten Satz, ohne ihn anhalten zu können. Jetzt stoppt „Pause“ immer. Auch ein einzeln angehörter Satz lässt sich anhalten: unten mit „Stopp“ oder am Satz selbst.
- **Themen der Wörter:** Die Wörter waren über Stichwörter in den englischen Bedeutungen einsortiert, dadurch standen z. B. 的 und 他 unter „Zeit“ und 是 unter „Orte“. Jetzt sind alle 5.363 Wörter von Hand ihren Themen zugeordnet, Grammatikwörter stehen unter „Kleine Wörter & Grammatik“.
- **Thema auf der Startseite:** Die vorgeschlagene Lektion wechselte bei jedem Neuzeichnen zufällig. Jetzt bleibt sie, bis du sie liest oder ein anderes Thema wählst. Das Thema wählst du in einem Blatt mit Kacheln statt in einer seitlichen Leiste (die beim Wischen zwischen den Tabs störte). Es gibt nur noch Themen, die auf deiner Stufe Texte haben, mit Anzahl der neuen Texte.
- **Wortliste:** „Meine“ zeigt wieder alle eigenen Wörter, auch wenn vorher ein Thema offen war. Beim Stufenwechsel bleibt das Thema offen, wenn es auf der neuen Stufe Wörter hat.
- **Jedes Siegel nur einmal:** Neunzehn Texte teilten sich ihr Siegel-Zeichen mit einem anderen Text (z. B. zweimal 家). Jetzt hat jeder Text sein eigenes.
- **Lesart von 过:** In „过了三天“ und „没过多久“ steht jetzt guò statt der Partikel guo, auch in der Aufnahme.
- **Nachsprechen ehrlich:** Während der Aufnahme lässt sich der Satz nicht mehr vorlesen. So bewertet die App nicht ihre eigene Stimme.
- **Wortliste folgt der Stufe:** Ändert man die HSK-Stufe unter „Stand“, zeigt die Wortliste jetzt diese Stufe (vorher blieb sie bei der ersten, z. B. immer 953 Wörter von HSK 3).
- **Stern zurücknehmen:** Ein Wort verschwindet jetzt wieder aus „Meine“ und aus der Wiederholung. Antippen beim Lesen merkt kein Wort mehr ungefragt.
- **Screenreader:** Auswahlfelder (z. B. HSK-Stufe, Stimme) sagen jetzt, welche Option gewählt ist.
- **Doppeltes Siegel bei HSK 3:** „Erkältung“ hatte dasselbe Siegel wie ein anderer Text, jetzt 冷.
- **„Zur Startseite“ nach einer Lektion** tat nichts, wenn das Nachsprechen direkt geöffnet wurde. Jetzt geht es immer zur Startseite.
- **Falsche Aussprache in der Wörterliste:** Rund 300 Wörter zeigten eine seltene Lesart oder einen Ortsnamen, z. B. 读 „dòu“ statt „dú“, 听 „yǐn“ statt „tīng“, 成功 als Ortsname statt „Erfolg“. Jetzt wird die übliche Lesart gewählt.
- **Absturzgefahr auf dem Handy:** fehlendes Paket expo-asset nachinstalliert, das expo-audio (Aufnahme anhören) braucht.
- **Pinyin:** Partikeln wie 了, 的, 得 stehen jetzt im neutralen Ton, 一 und 不 ändern ihren Ton richtig, z. B. 一直 yì zhí.

### Intern
- **Probelauf vor jeder APK:** Jede neue APK wird vor dem Ablegen im Android-Emulator installiert, über die vorige aktualisiert und ausprobiert (`tools/apk-starttest.py`). (ADR 0001)
- **Werkzeug für langsame Aufnahmen:** `tools/audio/make-slow.py` dehnt die normalen Satzaufnahmen vorab, `check-audio.mjs` prüft, dass sie aktuell sind. APK-Budget 110 MB. (ADR 0005)
- **Best-Practice-Recherche:** Abgleich mit Empfehlungen von Google, Expo und Duolingo und Studien zu älteren Nutzern, mit neun Vorschlägen (wissen/recherchen/2026-12-18-best-practices.md). Die alphabetische Wortreihenfolge wird jetzt beim Bauen berechnet statt bei jedem Start.
- **Lint ohne Warnungen:** `npm run lint` scheitert jetzt schon bei einer Warnung (`--max-warnings 0`). Eine übersehene Warnung „nicht benutzt“ hatte den Safari-Fehler versteckt.
- GitHub Actions checkout, setup-node und upload-artifact auf v7, Playwright 1.66 (ersetzt Dependabot-PRs #1 bis #4).
- Aufnahmen kleiner: Sätze Opus 16 kbit/s statt 20, Wörter 12 kbit/s, gemessen ohne Verlust an Erkennbarkeit. Wort-Zeiten im Bundle kompakt (gemeinsame Schlüssel, Dauer je Stimme). Wortliste für Aufnahmen schreibt `tools/build-texts.mjs` nach `tools/audio/words.json`.
- **Updates nur für passende APKs:** `runtimeVersion` richtet sich jetzt nach den nativen Paketen (`fingerprint`), damit ein Update nie eine ältere APK ohne diese Pakete erreicht. (ADR 0007)
- **Wort-Aufnahmen als eine Datei je Stimme** (Audio-Sprite mit Zeitbereichen statt 2.100 Einzeldateien): Hermes-Bundle 6,3 statt 6,8 MB. (ADR 0005)
- Workflow „APK-Größe messen“: lädt die neueste APK von EAS und zeigt die Aufteilung.
- `tools/audio/`: Aufnahmen erzeugen (Kokoro über sherpa-onnx), Lesart aus unserem Pinyin erzwingen, Gegenprüfung per Spracherkennung. `tools/check-audio.mjs` in content:check.
- Lesart im Quelltext erzwingbar (`种|zhòng`), Test gegen Reste von `|` in den Daten; Test, dass Siegel je Stufe verschieden sind.
- **Schrift für Schriftzeichen** auf die 1.811 Zeichen der App verkleinert (je Stärke rund 690 KB statt 14,8 MB). `tools/check-font.mjs` in `content:check` meldet fehlende Zeichen. Neuer E2E-Test für den Siegel-Ablauf.
- **App-Guidelines übernommen:** sieben Leitlinien aus dem Brain unter `wissen/guidelines/` (Einstieg, Definition of Done, UX/UI, Design, Referenz-Apps, Technik, Sicherheit). AGENTS.md verlangt sie als Pflichtlektüre, die PR-Vorlage enthält die Definition of Done.
- **Gestaltungs-Leitlinie** `wissen/gestaltung.md` mit messbaren Regeln, Kontrast-Tests, Playwright-Tests für Knopfgrößen und Zurück-Knopf, `tools/screens.mjs` für Vorher/Nachher-Bilder (hell, dunkel, 360 dp, große Schrift).
- **EAS-Projekt verknüpft:** Projekt-ID und Update-Adresse in app.json, damit Builds und Updates dasselbe Projekt nutzen.
- **expo-doctor in CI repariert:** leere Umgebungsvariable ließ den Prüfjob immer scheitern.
- **Android-Build per Klick:** Workflow „Android-Build (EAS)“ startet den APK-Build bei Expo aus GitHub Actions.
- **Prüfungen:** Lint, Typprüfung, Unit-Tests mit Mindestabdeckung, Inhaltsprüfung, Android-Bundle, Bildschirm-Tests mit Playwright; GitHub Actions und Pre-Push-Hook.
- **Arbeitsweise für Agenten:** AGENTS.md als Landkarte, Wissen in `wissen/`, ADRs, Vorlagen für Issue, PR und ADR, Hooks für Claude Code.
- **Release-Skript:** baut `release/<Version>` nur aus der Positivliste der Produktdateien; Test stellt sicher, dass Produktcode keine Entwicklungsdateien lädt.
