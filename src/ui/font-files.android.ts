import type { FontSource } from 'expo-font';

/**
 * Android: nichts zu laden. Schriften und Symbole baut `app.json` (expo-font) fest in die App ein, jede heißt wie ihre Datei. Beim Start
 * geladen, müsste Android sie erst in den Zwischenspeicher kopieren. Auf einem vollen Handy fehlten dann alle Symbole (Issue #162).
 */
export const FONT_FILES: Record<string, FontSource> = {};
