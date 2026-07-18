"""Reconstruye los atlas transparentes sin borrar tonos internos de piel.

El fondo cromático se elimina únicamente cuando pertenece a la región continua
que nace en los bordes. Así, colores parecidos dentro del personaje o de los
efectos especiales no se convierten accidentalmente en transparencia.
"""

from collections import deque
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
CHARACTERS = ("victor", "dani")
CORE_DISTANCE = 42
EDGE_DISTANCE = 88


def color_distance(pixel, key):
    return sum((int(pixel[index]) - int(key[index])) ** 2 for index in range(3)) ** 0.5


def rebuild(name: str):
    source_path = ROOT / "assets/sprites/source" / f"{name}-atlas-chroma.png"
    destination = ROOT / "assets/sprites/atlases" / f"{name}-atlas.png"
    source = Image.open(source_path).convert("RGB")
    width, height = source.size
    pixels = source.load()

    border_samples = []
    for x in range(width):
        border_samples.extend((pixels[x, 0], pixels[x, height - 1]))
    for y in range(height):
        border_samples.extend((pixels[0, y], pixels[width - 1, y]))
    key = tuple(sorted(sample[channel] for sample in border_samples)[len(border_samples) // 2] for channel in range(3))

    background = bytearray(width * height)
    queue = deque()
    for x in range(width):
        queue.extend(((x, 0), (x, height - 1)))
    for y in range(height):
        queue.extend(((0, y), (width - 1, y)))

    while queue:
        x, y = queue.popleft()
        index = y * width + x
        if background[index] or color_distance(pixels[x, y], key) > CORE_DISTANCE:
            continue
        background[index] = 1
        if x: queue.append((x - 1, y))
        if x + 1 < width: queue.append((x + 1, y))
        if y: queue.append((x, y - 1))
        if y + 1 < height: queue.append((x, y + 1))

    alpha = Image.new("L", source.size, 255)
    alpha_pixels = alpha.load()
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if background[index]:
                alpha_pixels[x, y] = 0
                continue
            touches_background = any(
                0 <= nx < width and 0 <= ny < height and background[ny * width + nx]
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
            )
            if touches_background:
                distance = color_distance(pixels[x, y], key)
                alpha_pixels[x, y] = max(0, min(255, round((distance - CORE_DISTANCE) / (EDGE_DISTANCE - CORE_DISTANCE) * 255)))

    output = source.convert("RGBA")
    output.putalpha(alpha)
    output.save(destination, optimize=True)
    print(f"{source_path.relative_to(ROOT)} -> {destination.relative_to(ROOT)}; key={key}")


if __name__ == "__main__":
    for character in CHARACTERS:
        rebuild(character)
