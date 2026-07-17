from __future__ import annotations

from collections import deque
from pathlib import Path
import math
import random

import numpy as np
from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / ".trellis" / "tasks" / "07-16-wind-chime-valley" / "research" / "assets-source"
PUBLIC = ROOT / "public" / "assets"
MAP_DIR = PUBLIC / "maps"
CHARACTER_DIR = PUBLIC / "characters"
WORD_DIR = PUBLIC / "words"


def connected_paper_alpha(image: Image.Image, threshold: int = 238) -> Image.Image:
    rgb = np.asarray(image.convert("RGB"))
    candidate = (rgb.min(axis=2) >= threshold) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 20)
    height, width = candidate.shape
    background = np.zeros((height, width), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    for x in range(width):
        if candidate[0, x]:
            queue.append((x, 0))
        if candidate[height - 1, x]:
            queue.append((x, height - 1))
    for y in range(height):
        if candidate[y, 0]:
            queue.append((0, y))
        if candidate[y, width - 1]:
            queue.append((width - 1, y))

    while queue:
        x, y = queue.popleft()
        if background[y, x] or not candidate[y, x]:
            continue
        background[y, x] = True
        if x > 0:
            queue.append((x - 1, y))
        if x + 1 < width:
            queue.append((x + 1, y))
        if y > 0:
            queue.append((x, y - 1))
        if y + 1 < height:
            queue.append((x, y + 1))

    alpha = Image.fromarray(np.where(background, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    result = image.convert("RGBA")
    result.putalpha(alpha)
    return result


def square_object(image: Image.Image, size: int = 512, padding: int = 28) -> Image.Image:
    rgba = connected_paper_alpha(image)
    bbox = rgba.getchannel("A").getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    max_side = size - padding * 2
    scale = min(max_side / rgba.width, max_side / rgba.height, 1)
    resized = rgba.resize((max(1, round(rgba.width * scale)), max(1, round(rgba.height * scale))), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    canvas.alpha_composite(resized, ((size - resized.width) // 2, (size - resized.height) // 2))
    return canvas


def save_webp(image: Image.Image, path: Path, quality: int = 88, target_bytes: int | None = None, lossless: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    current_quality = quality
    while True:
        image.save(path, "WEBP", quality=current_quality, method=6, lossless=lossless)
        if not target_bytes or path.stat().st_size <= target_bytes or current_quality <= 58:
            return
        current_quality -= 4


def crop_panorama() -> Image.Image:
    source = Image.open(SOURCE / "wind-chime-valley.png").convert("RGB")
    target_height = round(source.width * 9 / 16)
    top = max(0, min(source.height - target_height, 64))
    panorama = source.crop((0, top, source.width, top + target_height))
    save_webp(panorama, MAP_DIR / "wind-chime-valley.webp", quality=82, target_bytes=400_000)
    return panorama


def process_characters() -> None:
    sources = {
        "yinya-guide.webp": "yinya-guide.png",
        "yinya-listen.webp": "yinya-listen-v2.png",
    }
    for output_name, source_name in sources.items():
        character = square_object(Image.open(SOURCE / source_name), size=768, padding=24)
        save_webp(character, CHARACTER_DIR / output_name, quality=88, target_bytes=400_000)


def process_atlas() -> None:
    atlas = Image.open(SOURCE / "word-atlas.png").convert("RGB")
    names = [
        "bag", "cat", "bell", "lamp",
        "bird", "dog", "bridge", "river",
        "fish", "moon", "ball", "cloud",
        "door", "cow", "foot", "rice",
    ]
    cell_width = atlas.width // 4
    cell_height = atlas.height // 4
    for index, name in enumerate(names):
        column = index % 4
        row = index // 4
        cell = atlas.crop((column * cell_width, row * cell_height, (column + 1) * cell_width, (row + 1) * cell_height))
        save_webp(square_object(cell), WORD_DIR / f"{name}.webp", quality=88, target_bytes=180_000)


def scenic_word_crops(panorama: Image.Image) -> None:
    crops = {
        "sprout.webp": (0.00, 0.50, 0.25, 1.00),
        "sun.webp": (0.68, 0.00, 1.00, 0.43),
        "sound-stones.webp": (0.43, 0.63, 0.76, 1.00),
    }
    for name, (left, top, right, bottom) in crops.items():
        crop = panorama.crop((round(left * panorama.width), round(top * panorama.height), round(right * panorama.width), round(bottom * panorama.height)))
        side = min(crop.width, crop.height)
        crop = crop.crop(((crop.width - side) // 2, (crop.height - side) // 2, (crop.width + side) // 2, (crop.height + side) // 2))
        crop = crop.resize((512, 512), Image.Resampling.LANCZOS)
        save_webp(crop, WORD_DIR / name, quality=82, target_bytes=180_000)


def organic_mask(width: int, height: int, center: tuple[float, float], seed: int, radius_x: float, radius_y: float) -> Image.Image:
    rng = random.Random(seed)
    y, x = np.ogrid[:height, :width]
    cx, cy = center[0] * width, center[1] * height
    dx = (x - cx) / radius_x
    dy = (y - cy) / radius_y
    angle = np.arctan2(dy, dx)
    distortion = 1 + 0.15 * np.sin(angle * 5 + rng.random() * math.tau) + 0.08 * np.sin(angle * 9 + rng.random() * math.tau)
    distance = np.sqrt(dx * dx + dy * dy) / distortion
    alpha = np.clip((1.12 - distance) / 0.28, 0, 1)

    for _ in range(11):
        splat_angle = rng.random() * math.tau
        splat_distance = rng.uniform(0.72, 1.15)
        sx = cx + math.cos(splat_angle) * radius_x * splat_distance
        sy = cy + math.sin(splat_angle) * radius_y * splat_distance
        radius = rng.uniform(5, 18)
        splat = np.clip(1 - np.sqrt((x - sx) ** 2 + (y - sy) ** 2) / radius, 0, 1) * rng.uniform(0.45, 0.9)
        alpha = np.maximum(alpha, splat)

    alpha_image = Image.fromarray(np.round(alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))
    rgba = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    rgba.putalpha(alpha_image)
    return rgba


def build_masks() -> None:
    centers = [(0.12, 0.62), (0.25, 0.49), (0.39, 0.58), (0.53, 0.39), (0.66, 0.54), (0.79, 0.38), (0.89, 0.48)]
    for index, center in enumerate(centers, start=1):
        mask = organic_mask(768, 432, center, 1900 + index, 132, 112)
        save_webp(mask, MAP_DIR / f"reveal-{index}.webp", lossless=True)
    final_mask = organic_mask(512, 512, (0.5, 0.5), 2718, 205, 205)
    save_webp(final_mask, MAP_DIR / "reveal-final.webp", lossless=True)


def main() -> None:
    panorama = crop_panorama()
    process_characters()
    process_atlas()
    scenic_word_crops(panorama)
    build_masks()
    for path in sorted(PUBLIC.rglob("*.webp")):
        print(f"{path.relative_to(ROOT)}\t{path.stat().st_size}")


if __name__ == "__main__":
    main()
