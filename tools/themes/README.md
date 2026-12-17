# Themen der Wörter

Jedes HSK-Wort gehört zu einem oder mehreren Themen. Die Zuordnung steht von Hand in `hsk1.txt` bis `hsk6.txt`.
Eine Zeile beginnt mit einem Kürzel, dann folgen die Wörter, getrennt durch Leerzeichen. Ein Wort darf in
mehreren Zeilen stehen. Wörter, die nirgends stehen, landen in „Weitere Wörter“.

| Kürzel | Thema |
| --- | --- |
| f | Familie & Menschen |
| e | Essen & Trinken |
| z | Zeit & Datum |
| n | Zahlen & Mengen |
| o | Orte & Reisen |
| v | Wege & Verkehr |
| w | Wohnen & Alltag |
| a | Schule & Arbeit |
| b | Körper & Gesundheit |
| t | Natur & Wetter |
| g | Gefühle & Charakter |
| m | Einkaufen & Geld |
| h | Freizeit & Hobbys |
| s | Sprechen & Sprache |
| x | Kleine Wörter & Grammatik |

Nach einer Änderung: `node tools/themes/apply.mjs` schreibt die Themen in `assets/data/vocab.json`
(ohne die Wortliste neu zu laden). `node tools/build-vocab.mjs` nutzt dieselben Dateien.
Ein Wort, das es auf der Stufe nicht gibt, meldet das Skript als Fehler.
