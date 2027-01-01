# ADR 0007: Zwischen den Tabs wischen

Stand: 16.12.2026 · Status: angenommen

## Anlass
Elias möchte zwischen Lesen, Wörter und Stand wischen können. Die bisherige Tab-Leiste (`expo-router/js-tabs`) kann nur antippen.

## Entscheidung
- `expo-router/js-top-tabs` (react-native-tab-view mit nativem `react-native-pager-view` 9.0.7, Version laut Expo SDK 58) mit `tabBarPosition="bottom"` und eigener Leiste im bisherigen Aussehen. Die Seite folgt dem Finger, die Markierung hinter dem Zeichen blendet mit der Position über.
- `lazy` mit `lazyPreloadDistance: 1`: Beim Start wird nur „Lesen“ gebaut, der Nachbar danach. Schont schwache Handys.
- Im Browser kein Wischen: Safari nutzt waagerechtes Wischen für Zurück und Vor, das würde sich beißen.
- Wischen ist nur eine Abkürzung, Antippen bleibt der Hauptweg (gestaltung.md Regel 2).
- `runtimeVersion` jetzt `fingerprint` statt `appVersion`: Ein Update per OTA erreicht nur APKs mit denselben nativen Paketen. Sonst würde ein OTA-Update mit pager-view eine ältere APK ohne dieses Paket abstürzen lassen.

## Alternativen
- Eigene Wischgeste mit react-native-gesture-handler auf jeder Seite: ohne neues natives Paket, aber die Seite folgt dem Finger nicht und waagerechte Listen kämpfen mit der Geste.
- Material 3 rät bei unterer Navigation eher vom Wischen ab. Elias wünscht es, und Apps wie WhatsApp machen es vor. Weil Antippen bleibt, verliert niemand etwas.

## Folgen
- Neues natives Paket: wirkt erst mit einer neuen APK, nicht per OTA.
- Auf einem echten Android-Gerät prüfen: Wischen auf Startseite und Wortliste, Zurück-Taste, Leistung beim ersten Wechsel.

## Lessons Learned
- Mit `runtimeVersion: appVersion` muss man bei jedem nativen Paket daran denken, die Version zu erhöhen. `fingerprint` macht das automatisch.
- Nachtrag 30.12.2026: Auf dem iPhone springt ein Tipp auf die Leiste direkt zur Seite (`animationEnabled`), wie in anderen iPhone-Apps. Beim Gleiten blieb „Lesen“ dort manchmal leer ([iphone.md](../../wissen/iphone.md), Issue #149). Gewischt wird weiter, auf Android gleitet es wie bisher.
- Nachtrag 01.01.2027: `lazyPreloadDistance` wirkt seit Expo SDK 58 nicht mehr. Der Router baut eine Seite mit `lazy` erst, wenn man sie öffnet (`usePreloadPlaceholderRoutes` fragt nur nach `lazy`). Auf dem Handy gibt die App die anderen Reiter darum selbst nacheinander frei, gut eine Sekunde nach dem Start (`useTabsAhead` in `(tabs)/_layout.tsx`). Im Browser lädt jede Seite weiter erst beim Öffnen. (Issue #181)
