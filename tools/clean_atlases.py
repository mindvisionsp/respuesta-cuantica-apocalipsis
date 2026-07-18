from collections import deque
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
GROUPS = [
    (ROOT / "assets/sprites/atlases", ROOT / "assets/sprites/atlases/clean"),
    (ROOT / "assets/enemies/atlases/transparent", ROOT / "assets/enemies/atlases/clean"),
    (ROOT / "assets/bosses/atlases/transparent", ROOT / "assets/bosses/atlases/clean"),
]

TRIMS = [
    (10, 3, 4),
    (16, 18, 5),
    (18, 10, 6),
    (24, 18, 8),
    (16, 18, 6),
    (12, 14, 4),
]


def components(alpha: Image.Image):
    width, height = alpha.size
    pixels = alpha.load()
    seen = bytearray(width * height)
    found = []
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if seen[index] or pixels[x, y] <= 18:
                continue
            queue = deque([(x, y)])
            seen[index] = 1
            points = []
            min_x = max_x = x
            min_y = max_y = y
            while queue:
                px, py = queue.popleft()
                points.append((px, py))
                min_x = min(min_x, px); max_x = max(max_x, px)
                min_y = min(min_y, py); max_y = max(max_y, py)
                for nx in range(max(0, px - 1), min(width, px + 2)):
                    for ny in range(max(0, py - 1), min(height, py + 2)):
                        ni = ny * width + nx
                        if not seen[ni] and pixels[nx, ny] > 18:
                            seen[ni] = 1
                            queue.append((nx, ny))
            found.append({"points": points, "area": len(points), "box": (min_x, min_y, max_x, max_y)})
    return found


def box_distance(a, b):
    ax1, ay1, ax2, ay2 = a
    bx1, by1, bx2, by2 = b
    dx = max(0, bx1 - ax2 - 1, ax1 - bx2 - 1)
    dy = max(0, by1 - ay2 - 1, ay1 - by2 - 1)
    return (dx * dx + dy * dy) ** 0.5


def clean_cell(cell: Image.Image, row: int):
    width, height = cell.size
    inset_x, inset_top, inset_bottom = TRIMS[row]
    allowed = Image.new("L", (width, height), 0)
    allowed.paste(255, (inset_x, inset_top, width - inset_x, height - inset_bottom))
    alpha = Image.composite(cell.getchannel("A"), Image.new("L", cell.size, 0), allowed)
    groups = [group for group in components(alpha) if group["area"] >= 8]
    if not groups:
        return Image.new("RGBA", cell.size, (0, 0, 0, 0))

    target_x, target_y = width * 0.5, height * (0.58 if row < 5 else 0.64)
    def score(group):
        x1, y1, x2, y2 = group["box"]
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        distance = ((cx - target_x) ** 2 + ((cy - target_y) * 0.8) ** 2) ** 0.5
        return group["area"] / (1 + distance * 0.055)

    main = max(groups, key=score)
    keep = [main]
    changed = True
    proximity = 10 if row == 3 else 7
    while changed:
        changed = False
        for group in groups:
            if group in keep or group["area"] < 12:
                continue
            if min(box_distance(group["box"], kept["box"]) for kept in keep) <= proximity:
                keep.append(group)
                changed = True

    mask = Image.new("L", cell.size, 0)
    mask_pixels = mask.load()
    source_alpha = cell.getchannel("A").load()
    for group in keep:
        for x, y in group["points"]:
            mask_pixels[x, y] = source_alpha[x, y]
    result = cell.copy()
    result.putalpha(mask)
    return result


def clean_atlas(source: Path, destination: Path):
    image = Image.open(source).convert("RGBA")
    width, height = image.size
    cell_width, cell_height = width // 8, height // 6
    output = Image.new("RGBA", image.size, (0, 0, 0, 0))
    for row in range(6):
        band_top = max(0, row * cell_height - 20)
        band_bottom = min(height, (row + 1) * cell_height + 20)
        band = image.crop((0, band_top, width, band_bottom))
        found = [group for group in components(band.getchannel("A")) if group["area"] >= 100]
        if not found:
            continue
        largest = max(group["area"] for group in found)
        candidates = [group for group in found if group["area"] >= max(180, largest * .35)]
        candidates = sorted(candidates, key=lambda group: group["area"], reverse=True)[:8]
        candidates.sort(key=lambda group: (group["box"][0] + group["box"][2]) / 2)

        centers = [(group["box"][0] + group["box"][2]) / 2 for group in candidates]
        slots = [None] * 8
        if len(candidates) == 1:
            slots = candidates * 8
        else:
            first, last = min(centers), max(centers)
            for group, center in zip(candidates, centers):
                slot = round((center - first) / max(1, last - first) * 7)
                if slots[slot] is None or group["area"] > slots[slot]["area"]:
                    slots[slot] = group
            for index in range(8):
                if slots[index] is None:
                    present = [i for i, value in enumerate(slots) if value is not None]
                    nearest = min(present, key=lambda value: abs(value - index))
                    slots[index] = slots[nearest]

        for column, main in enumerate(slots):
            keep = [main]
            x1 = max(0, min(group["box"][0] for group in keep) - 3)
            y1 = max(0, min(group["box"][1] for group in keep) - 3)
            x2 = min(width - 1, max(group["box"][2] for group in keep) + 3)
            y2 = min(band.height - 1, max(group["box"][3] for group in keep) + 3)
            crop = band.crop((x1, y1, x2 + 1, y2 + 1))
            mask = Image.new("L", crop.size, 0)
            mask_pixels = mask.load()
            band_alpha = band.getchannel("A").load()
            for group in keep:
                for x, y in group["points"]:
                    if x1 <= x <= x2 and y1 <= y <= y2:
                        mask_pixels[x - x1, y - y1] = band_alpha[x, y]
            crop.putalpha(mask)

            max_width, max_height = cell_width - 8, cell_height - 8
            scale = min(1, max_width / crop.width, max_height / crop.height)
            if scale < 1:
                crop = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))), Image.Resampling.NEAREST)
            paste_x = column * cell_width + (cell_width - crop.width) // 2
            paste_y = row * cell_height + cell_height - crop.height - 4
            output.alpha_composite(crop, (paste_x, paste_y))
    destination.parent.mkdir(parents=True, exist_ok=True)
    output.save(destination, optimize=True)


if __name__ == "__main__":
    for source_dir, destination_dir in GROUPS:
        for source in sorted(source_dir.glob("*.png")):
            destination = destination_dir / source.name
            clean_atlas(source, destination)
            print(f"{source.relative_to(ROOT)} -> {destination.relative_to(ROOT)}")
