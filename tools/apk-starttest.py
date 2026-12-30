"""Starttest für die fertige APK im Android-Emulator (nur Werkzeug, läuft in GitHub Actions).

Installiert auf Wunsch erst eine ältere APK und dann die neue darüber (wie auf dem echten Handy), geht durch
Einstieg und erste Geschichte, spielt sie vor, springt durch alle Reiter und prüft, dass die App nicht abstürzt.
Aufruf: python3 tools/apk-starttest.py neu.apk [--vorher alt.apk] [--bilder ordner]
"""
import argparse
import json
import pathlib
import re
import subprocess
import time
import xml.etree.ElementTree as ET

PAKET = 'app.dudu.chinesisch'


def adb(*args, check=True, timeout=300, binaer=False):
    r = subprocess.run(['adb', *args], capture_output=True, timeout=timeout)
    if check and r.returncode != 0:
        raise SystemExit(f'adb {" ".join(args)}: {(r.stdout + r.stderr).decode(errors="replace")[-600:]}')
    return r.stdout if binaer else r.stdout.decode(errors='replace')


def baum():
    """Was gerade auf dem Bildschirm steht. Die alte Antwort kommt vorher weg, sonst liest man sie bei Last noch einmal."""
    adb('shell', 'rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml', check=False, timeout=60)
    try:
        return ET.fromstring(adb('exec-out', 'cat', '/sdcard/ui.xml', check=False))
    except ET.ParseError:
        return ET.Element('leer')


def rahmen(n):
    return tuple(map(int, re.findall(r'-?\d+', n.get('bounds', '[0,0][0,0]'))))


def ragt_heraus(wurzel):
    """Texte, die unten aus ihrer Karte ragen. Dann ist die Karte zu niedrig und liegt mit der nächsten übereinander (Issue #134)."""
    unten = next((rahmen(n)[3] for n in wurzel.iter('node')), 0)  # Unterkante des Fensters: Was dort abgeschnitten ist, zählt nicht
    return [t.get('text') for k in wurzel.iter('node') if k.get('clickable') == 'true' and rahmen(k)[3] < unten
            for t in k.iter('node') if t.get('text') and rahmen(t)[3] > rahmen(k)[3]]


def knoten():
    """Alle sichtbaren Elemente als (Text oder Bezeichnung, Mitte x, Mitte y)."""
    liste = []
    for n in baum().iter('node'):
        x1, y1, x2, y2 = rahmen(n)
        for text in {n.get('text', ''), n.get('content-desc', '')} - {''}:
            liste.append((text, (x1 + x2) // 2, (y1 + y2) // 2))
    return liste


def lebt():
    return bool(adb('shell', 'pidof', PAKET, check=False).strip())


def warte_auf(text, sekunden=90, wischen=False):
    """Wartet, bis ein Element mit genau diesem Text da ist; wischt auf Wunsch nach unten."""
    ende = time.time() + sekunden
    while time.time() < ende:
        liste = knoten()
        for t, x, y in liste:
            if t == text:
                return x, y
        # Der Emulator meldet bei Last „… reagiert nicht“ für Systemdienste: warten antippen.
        for t, x, y in liste:
            if t in ('Wait', 'Warten'):
                adb('shell', 'input', 'tap', str(x), str(y))
        if wischen:
            adb('shell', 'input', 'swipe', '500', '1500', '500', '700', '300')
        time.sleep(1)
    raise SystemExit(f'FEHLER: „{text}“ nicht gefunden. Sichtbar: {[t for t, _, _ in knoten()][:30]}')


def tippe(text, **kw):
    x, y = warte_auf(text, **kw)
    time.sleep(0.7)  # Einblende-Bewegung abwarten, dann die endgültige Stelle nehmen
    x, y = warte_auf(text, sekunden=20)
    adb('shell', 'input', 'tap', str(x), str(y))


def reiter_durch():
    """Scrollt die Startseite, springt hinter einer anderen Seite durch die Reiter und zurück. Danach muss die Startseite noch reagieren:
    Früher lag eine unsichtbare Seite über ihr und fing jeden Tipp ab (Issue #147). Auf anderen Wegen passierte es nur manchmal."""
    app = json.loads((pathlib.Path(__file__).parent.parent / 'app.json').read_text(encoding='utf8'))['expo']
    schema = app['scheme'] + ('-test' if PAKET.endswith('.test') else '')
    warte_auf('Lektion starten')
    time.sleep(3)
    adb('shell', 'input', 'swipe', '400', '1100', '400', '300', '700')
    time.sleep(2)
    for seite in ('words', 'schreiben', 'me', 'review', ''):
        adb('shell', f"am start -W -a android.intent.action.VIEW -d '{schema}://{seite}' {PAKET}")
        time.sleep(4)
    tippe('Lektion starten')
    try:
        warte_auf('Nachsprechen', sekunden=30)
    except SystemExit as e:
        raise SystemExit(f'FEHLER: Die Startseite reagiert nach dem Wechsel der Reiter nicht auf Tippen. {e}') from None


def main():
    p = argparse.ArgumentParser()
    p.add_argument('apk')
    p.add_argument('--vorher')
    p.add_argument('--bilder', default='starttest')
    a = p.parse_args()
    bilder = pathlib.Path(a.bilder)
    bilder.mkdir(parents=True, exist_ok=True)

    def bild(name):
        (bilder / f'{name}.png').write_bytes(adb('exec-out', 'screencap', '-p', binaer=True))

    def starte():
        adb('shell', 'am', 'force-stop', PAKET)
        aus = adb('shell', 'am', 'start', '-W', '-n', f'{PAKET}/.MainActivity')
        m = re.search(r'TotalTime: (\d+)', aus)
        print('Start:', m.group(1) if m else '?', 'ms bis zum ersten Bild (Emulator)')

    print('Gerät:', adb('shell', 'getprop', 'ro.product.cpu.abilist').strip())
    adb('uninstall', PAKET, check=False)
    adb('logcat', '-c', check=False)
    try:
        if a.vorher:
            print('Installiere vorige APK, Einstieg darin:', adb('install', a.vorher).strip()[-10:])
            starte()
            einstieg()
            print('Installiere neue APK darüber:', adb('install', '-r', a.apk).strip()[-10:])
            starte()
        else:
            print('Installiere:', adb('install', a.apk).strip()[-10:])
            starte()
            einstieg()
        warte_auf('Lektion starten', sekunden=120)
        bild('1-start')
        print('ok: Startseite', '(Lernstand nach dem Update noch da)' if a.vorher else '')
        tippe('Lektion starten')
        warte_auf('Nachsprechen')
        bild('2-lektion')
        print('ok: Lektion offen')
        vorlesen = next((t for t, _, _ in knoten() if 'vorlesen' in t.lower()), None)
        if not vorlesen:
            raise SystemExit(f'FEHLER: kein Vorlesen-Knopf. Sichtbar: {[t for t, _, _ in knoten()][:40]}')
        tippe(vorlesen)
        # Gestartete Wiedergabe steht in den Audio-Diensten des Systems.
        for _ in range(20):
            if 'state:started' in adb('shell', 'dumpsys', 'audio', check=False):
                break
            time.sleep(0.5)
        else:
            raise SystemExit('FEHLER: Vorlesen startet keine Wiedergabe.')
        bild('3-vorlesen')
        print('ok: Vorlesen spielt')
        starte()
        reiter_durch()
        print('ok: Startseite reagiert nach dem Wechsel der Reiter')
        for _ in range(3):
            starte()
            warte_auf('Lektion starten')
        if not lebt():
            raise SystemExit('FEHLER: App läuft nicht mehr.')
        absturz = [z for z in adb('logcat', '-d', '-b', 'crash', check=False).splitlines() if PAKET in z]
        if absturz:
            raise SystemExit('FEHLER: Absturz\n' + '\n'.join(absturz[:20]))
        print('ok: kein Absturz')
    finally:
        try:
            bild('9-ende')
            (bilder / 'logcat.txt').write_text(adb('logcat', '-d', check=False))
        except Exception as e:  # Bilder und Protokoll sind Beiwerk, der eigentliche Fehler zählt
            print('Bild oder Protokoll fehlt:', e)


def einstieg():
    warte_auf('HSK 3', sekunden=180)
    time.sleep(3)  # Einblenden abwarten
    if zu_lang := ragt_heraus(baum()):
        raise SystemExit(f'FEHLER: Karten überlappen auf der Begrüßungsseite: {zu_lang}')
    tippe('HSK 3')
    tippe("Los geht's", wischen=True)
    tippe('Einführung überspringen')
    warte_auf('Lektion starten')


if __name__ == '__main__':
    main()
