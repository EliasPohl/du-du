---
titel: "App-Guidelines: Datenschutz und Sicherheit"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Datenschutz und Sicherheit für künftige Apps: Datensparsamkeit, OWASP MASVS als Prüfliste, Geheimnisse, Berechtigungen, Abhängigkeiten."
sicherheit: allgemein
---

# Datenschutz und Sicherheit

Teil von [app-guidelines](app-guidelines.md). Gilt für jede App; bei reinen Offline-Apps ohne Konten genügen die Grundregeln.

## Grundregeln

1. **Datensparsam:** nur Daten erheben, die eine Funktion wirklich braucht; am besten bleiben sie auf dem Gerät.
   Datenschutz durch Technikgestaltung und datenschutzfreundliche Voreinstellungen verlangt auch die DSGVO (Art. 25).
   (Allgemein)
2. **Kein Tracking ohne Entscheidung:** Analyse- und Absturzdienste nur nach dokumentierter Entscheidung, ohne
   personenbezogene Daten, in der Datenschutzerklärung genannt, wo nötig mit Einwilligung. (Allgemein)
3. **Geheimnisse nie im Code oder Repo:** Schlüssel in der Build-Umgebung (EAS Secrets, GitHub Secrets); alles im
   App-Paket gilt als öffentlich lesbar. Geheimnis-Scan in CI (z. B. gitleaks, GitHub Secret Scanning). (Allgemein)
4. **Berechtigungen:** so wenige wie möglich, erst beim Bedarf erfragen, mit Grund; App funktioniert weiter, wenn
   abgelehnt. (Allgemein)
5. **Abhängigkeiten:** wenige, gepflegte Pakete; automatische Hinweise auf Sicherheitslücken (Dependabot,
   `npm audit` in CI); Lizenzen prüfen. (Allgemein)

## Prüfliste OWASP MASVS

Der Standard für Mobil-App-Sicherheit ist OWASP MASVS, Version 2.1 (2024), mit acht Gruppen. **Belegt:**
github.com/OWASP/masvs. Je Gruppe die Leitfrage:

| Gruppe | Leitfrage |
|---|---|
| Storage | Liegen sensible Daten nur im sicheren Speicher (Keystore/Keychain, `expo-secure-store`), nie in Logs oder Backups? |
| Crypto | Nur Standard-Verfahren der Plattform, keine eigene Verschlüsselung, keine festen Schlüssel? |
| Auth | Login über bewährte Verfahren (OAuth/OIDC, Passkeys), Sitzungen laufen ab, Prüfung auf dem Server? |
| Network | Nur HTTPS (TLS), kein Abschalten der Zertifikatsprüfung? |
| Platform | Deep Links und Eingaben von außen werden geprüft, WebViews eingeschränkt? |
| Code | Aktuelle SDKs und Pakete, Eingaben validiert, Debug-Funktionen im Release aus? |
| Resilience | Nur falls nötig (Bezahlen, Geheimnisse): Schutz gegen Manipulation? |
| Privacy | Datensparsam, transparent, Nutzer kann Daten löschen und exportieren? |

Die Testanleitung dazu ist OWASP MASTG (github.com/OWASP/mastg). (Allgemein)

## Wenn später Konten oder Server dazukommen

- Datenschutzerklärung, Löschfunktion in der App, Auftragsverarbeitung mit Dienstleistern, Server in der EU
  bevorzugt. Für den Play Store ist das Formular „Datensicherheit“ Pflicht. (Allgemein; Details vor dem Bau mit
  aktueller Quelle prüfen: **Offen**)
- Bezahlfunktionen und Gesundheitsdaten erst nach eigener Recherche mit Quellen. (Offen)

Themen: #app-entwicklung #sicherheit #datenschutz #owasp
