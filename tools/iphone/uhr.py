#!/usr/bin/env python3
"""uhr.py <Ordner mit PNG-Bildern> : Kann man Uhr und Akku oben auf jedem Bild lesen?

Vergleicht links oben, wo auf iPhone und iPad die Uhr oder der Netzbetreiber steht, die Farbe der Schrift mit dem Hintergrund. Druckt jedes
Bild, auf dem beides fast gleich ist, und endet dann mit 1. Kommt ohne fremde Pakete aus, denn der Mac von GitHub hat kein Pillow. (Issue #157)
"""
import struct
import sys
import zlib
from pathlib import Path

# So groß muss der Abstand zwischen Schrift und Hintergrund mindestens sein (0 bis 255). Schwarz auf Weiß sind 255, die schlecht lesbare Uhr hatte 20.
MIN = 90
# Hier steht links oben keine Uhr: Quer gehaltene Bilder liegen auf der Seite, und die Mitteilung verdeckt auf dem iPhone SE die Leiste.
SKIP = ('quer', 'erinnerung-an')


def bright(file: Path) -> list[int]:
    """Helligkeit (0 bis 255) aller Punkte in dem Streifen, in dem die Uhr steht, der Größe nach."""
    data = file.read_bytes()
    pos, packed = 8, b''
    while pos < len(data):
        size, kind = struct.unpack('>I4s', data[pos:pos + 8])
        if kind == b'IHDR':
            width, height, depth, color = struct.unpack('>IIBB', data[pos + 8:pos + 18])
        elif kind == b'IDAT':
            packed += data[pos + 8:pos + 8 + size]
        pos += size + 12
    channels = {0: 1, 2: 3, 4: 2, 6: 4}[color]
    step = channels * depth // 8
    # Hohe iPhones haben die Uhr neben der Kamera, das iPhone SE ganz oben, das iPad fast ganz oben.
    ratio = height / width
    top, bottom = (0.018, 0.046) if ratio > 2 else (0, 0.029) if ratio > 1.6 else (0.004, 0.03)
    rows, line = int(height * bottom), width * step
    raw = zlib.decompressobj().decompress(packed, rows * (line + 1))
    above, found = bytearray(line), []
    for y in range(rows):
        kind, row = raw[y * (line + 1)], bytearray(raw[y * (line + 1) + 1:(y + 1) * (line + 1)])
        for i in range(line):
            a, b, c = row[i - step] if i >= step else 0, above[i], above[i - step] if i >= step else 0
            if kind == 1:
                row[i] = (row[i] + a) & 255
            elif kind == 2:
                row[i] = (row[i] + b) & 255
            elif kind == 3:
                row[i] = (row[i] + (a + b) // 2) & 255
            elif kind == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                row[i] = (row[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        above = row
        if y >= height * top:
            for x in range(int(width * 0.01), int(width * 0.3)):
                rgb = [row[x * step + k * depth // 8] for k in range(3 if channels > 2 else 1)]
                found.append(sum(rgb) // len(rgb))
    return sorted(found)


def contrast(file: Path) -> int:
    """Größter Abstand zwischen Hintergrund (Mitte) und Schrift (die hellsten und dunkelsten zwei Promille bleiben als Rauschen weg)."""
    v = bright(file)
    ground = v[len(v) // 2]
    return max(v[int(len(v) * 0.998)] - ground, ground - v[int(len(v) * 0.002)])


if __name__ == '__main__':
    files = sorted(f for f in Path(sys.argv[1]).glob('*.png') if not any(s in f.stem for s in SKIP))
    bad = [(f.stem, n) for f in files if (n := contrast(f)) < MIN]
    for name, n in bad:
        print(f'Uhr schlecht zu lesen: {name} (Abstand {n})')
    print(f'Uhr lesbar auf {len(files) - len(bad)} von {len(files)} Bildern.')
    sys.exit(1 if bad else 0)
