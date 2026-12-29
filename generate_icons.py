"""Generate the PNG home-screen icons using only Python's standard library."""
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "icons"
ROOT.mkdir(exist_ok=True)

def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)

def make_icon(size, filename):
    # Two samples per axis smooth the capsule outline at every output size.
    samples = 2
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            rgb = [0, 0, 0]
            for sy in range(samples):
                for sx in range(samples):
                    px = (x + (sx + .5) / samples) / size - .5
                    py = (y + (sy + .5) / samples) / size - .5
                    u = (px - py) / math.sqrt(2)
                    v = (px + py) / math.sqrt(2)
                    distance = math.hypot(max(abs(u) - .145, 0), v)
                    outline = abs(distance - .105) < .017
                    divider = abs(u) < .016 and abs(v) < .108
                    light = max(0, 1 - math.hypot(px + .38, py + .4))
                    color = (36 + 12 * light, 104 + 18 * light, 83 + 15 * light)
                    if outline or divider:
                        color = (244, 251, 246)
                    for i in range(3):
                        rgb[i] += color[i]
            rows.extend(round(c / (samples * samples)) for c in rgb)
    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    (ROOT / filename).write_bytes(png)

for size, filename in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png"), (512, "maskable-512.png")]:
    make_icon(size, filename)
