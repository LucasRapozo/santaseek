from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image

RAW_DIR = Path("raw_assets")
PUBLIC_DIR = Path("public")


def ensure_dir(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def remove_white_bg_floodfill(img: Image.Image) -> Image.Image:
    """Remove apenas o fundo branco externo via flood-fill, preservando neve interna."""
    rgba = img.convert("RGBA")
    arr = np.array(rgba)
    h, w, _ = arr.shape

    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)

    # Branco puro ou quase branco de compressao JPEG (sem pegar neve azulada ou brilho amarelo)
    is_white = (min_c >= 238) & ((max_c - min_c) <= 14)

    bg = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    # Sementes em todas as 4 bordas da celula
    for x in range(w):
        for y in (0, h - 1):
            if is_white[y, x] and not bg[y, x]:
                bg[y, x] = True
                queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_white[y, x] and not bg[y, x]:
                bg[y, x] = True
                queue.append((y, x))

    while queue:
        cy, cx = queue.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_white[ny, nx]:
                bg[ny, nx] = True
                queue.append((ny, nx))

    alpha = np.where(bg, 0, 255).astype(np.uint8)

    # Suaviza 1px da borda externa quase branca (anti-aliasing de JPEG)
    adj_bg = np.zeros((h, w), dtype=bool)
    adj_bg[1:, :] |= bg[:-1, :]
    adj_bg[:-1, :] |= bg[1:, :]
    adj_bg[:, 1:] |= bg[:, :-1]
    adj_bg[:, :-1] |= bg[:, 1:]

    fringe = adj_bg & (~bg) & (min_c >= 195) & ((max_c - min_c) <= 22)
    alpha[fringe] = np.clip((242 - min_c[fringe]) * 5, 0, 220).astype(np.uint8)

    arr[:, :, 3] = alpha
    out = Image.fromarray(arr, mode="RGBA")
    bbox = out.getbbox()
    return out.crop(bbox) if bbox else out


def remove_green_screen(img: Image.Image) -> Image.Image:
    """Chroma-key verde com despill e un-premultiply para bordas limpas sem halo verde."""
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.float32)

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    max_rb = np.maximum(r, b)
    green_excess = np.clip(g - max_rb, 0.0, 255.0)

    # Transicao suave de opacidade baseada na dominancia de verde
    alpha = np.clip(1.0 - (green_excess - 16.0) / (205.0 - 16.0), 0.0, 1.0)
    g_despill = np.minimum(g, max_rb)

    # Remove mistura do verde nos pixels semitransparentes da borda
    safe_a = np.where(alpha > 0.06, alpha, 1.0)
    r_out = np.where(alpha > 0.06, np.clip(r / safe_a, 0, 255), 255)
    g_out = np.where(alpha > 0.06, np.clip(g_despill / safe_a, 0, 255), 255)
    b_out = np.where(alpha > 0.06, np.clip(b / safe_a, 0, 255), 255)

    out_arr = np.stack([r_out, g_out, b_out, alpha * 255.0], axis=-1).astype(np.uint8)
    out = Image.fromarray(out_arr, mode="RGBA")
    bbox = out.getbbox()
    return out.crop(bbox) if bbox else out


def resize_max(img: Image.Image, max_side: int) -> Image.Image:
    w, h = img.size
    if max(w, h) <= max_side:
        return img
    scale = max_side / max(w, h)
    return img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)


def process_bases() -> None:
    out_dir = PUBLIC_DIR / "maps" / "bases"
    ensure_dir(out_dir)

    bases = {
        "base-village.jpg": "village.webp",
        "base-workshop.jpg": "workshop.webp",
        "base-polar-station.jpg": "polar-station.webp",
    }
    for src_name, dst_name in bases.items():
        src = RAW_DIR / src_name
        if not src.exists():
            print(f"[SKIP] {src} nao encontrado")
            continue
        img = Image.open(src).convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
        dst = out_dir / dst_name
        img.save(dst, "WEBP", quality=86, method=6)
        print(f"[OK] {dst} ({dst.stat().st_size // 1024} KB)")


def slice_grid(src_name: str, out_subdir: str, rows: int, cols: int, names: list[str], max_side: int = 560) -> None:
    src = RAW_DIR / src_name
    if not src.exists():
        print(f"[SKIP] {src} nao encontrado")
        return

    out_dir = PUBLIC_DIR / "maps" / "objects" / out_subdir
    ensure_dir(out_dir)

    img = Image.open(src)
    w, h = img.size
    cell_w = w / cols
    cell_h = h / rows

    idx = 0
    for row in range(rows):
        for col in range(cols):
            if idx >= len(names):
                break
            name = names[idx]
            idx += 1
            if not name:
                continue
            box = (int(col * cell_w), int(row * cell_h), int((col + 1) * cell_w), int((row + 1) * cell_h))
            cell = img.crop(box)
            cleaned = remove_white_bg_floodfill(cell)
            cleaned = resize_max(cleaned, max_side)
            dst = out_dir / f"{name}.webp"
            cleaned.save(dst, "WEBP", quality=88, method=6)
            print(f"[OK] {dst} ({cleaned.size[0]}x{cleaned.size[1]}, {dst.stat().st_size // 1024} KB)")


def process_blizzard() -> None:
    src = RAW_DIR / "blizzard-green.jpg"
    if not src.exists():
        print(f"[SKIP] {src} nao encontrado")
        return

    out_dir = PUBLIC_DIR / "effects"
    ensure_dir(out_dir)

    img = Image.open(src)
    cleaned = remove_green_screen(img)
    cleaned = resize_max(cleaned, 512)

    # Salva em PNG (ja usado no codigo atual) e WEBP (mais leve)
    png_dst = out_dir / "blizzard-cloud.png"
    webp_dst = out_dir / "blizzard-cloud.webp"
    cleaned.save(png_dst, "PNG", optimize=True)
    cleaned.save(webp_dst, "WEBP", quality=88, method=6)
    print(f"[OK] {png_dst} ({png_dst.stat().st_size // 1024} KB)")
    print(f"[OK] {webp_dst} ({webp_dst.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    process_bases()

    slice_grid(
        "sheet-village.jpg",
        "village",
        rows=2,
        cols=3,
        names=["chalet", "stall", "ice-rink", "tree", "sleigh", "lamppost"],
    )
    slice_grid(
        "sheet-workshop.jpg",
        "workshop",
        rows=2,
        cols=3,
        names=["workbench", "shelf", "rug", "conveyor", "wrapping-desk", "crate"],
    )
    slice_grid(
        "sheet-polar-station.jpg",
        "polar-station",
        rows=2,
        cols=3,
        names=["locomotive", "carriage", "kiosk", "clock-tower", "bench", "pine-tree"],
    )
    # Se voce gerar a versao horizontal do trem, ela sobrescreve automaticamente locomotive e carriage
    slice_grid(
        "sheet-polar-train.jpg",
        "polar-station",
        rows=2,
        cols=1,
        names=["locomotive", "carriage"],
        max_side=720,
    )

    process_blizzard()
    print("\nConcluido! Confira os recortes em public/maps/ e public/effects/.")