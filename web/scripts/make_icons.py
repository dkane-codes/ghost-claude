# /// script
# dependencies = ["pillow", "cairosvg"]
# ///
from io import BytesIO
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).parent.parent / "public" / "icons"
BG = (10, 10, 12)
GREEN = "#22ff88"

# Font Awesome v6 solid `ghost` — path copied from the installed package so
# the home-screen icon and the in-app EmptyState glyph are visually identical.
FA_GHOST_PATH = (
    "M40.1 467.1l-11.2 9c-3.2 2.5-7.1 3.9-11.1 3.9C8 480 0 472 0 462.2L0 192"
    "C0 86 86 0 192 0S384 86 384 192l0 270.2c0 9.8-8 17.8-17.8 17.8"
    "c-4 0-7.9-1.4-11.1-3.9l-11.2-9c-13.4-10.7-32.8-9-44.1 3.9L269.3 506"
    "c-3.3 3.8-8.2 6-13.3 6s-9.9-2.2-13.3-6l-26.6-30.5c-12.7-14.6-35.4-14.6-48.2 0"
    "L141.3 506c-3.3 3.8-8.2 6-13.3 6s-9.9-2.2-13.3-6L84.2 471"
    "c-11.3-12.9-30.7-14.6-44.1-3.9zM160 192a32 32 0 1 0 -64 0 32 32 0 1 0 64 0z"
    "m96 32a32 32 0 1 0 0-64 32 32 0 1 0 0 64z"
)
FA_W, FA_H = 384, 512


def ghost_rgba(target_height: int) -> Image.Image:
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {FA_W} {FA_H}">'
        f'<path fill="{GREEN}" d="{FA_GHOST_PATH}"/>'
        f"</svg>"
    )
    png = cairosvg.svg2png(
        bytestring=svg.encode(),
        output_height=target_height,
        output_width=int(target_height * FA_W / FA_H),
    )
    return Image.open(BytesIO(png)).convert("RGBA")


def make(size: int, safe_ratio: float, path: Path) -> None:
    img = Image.new("RGB", (size, size), BG)

    # thin hairline border — carries the cyberpunk frame feel
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    inset = int(size * 0.06)
    rd.rectangle(
        [inset, inset, size - inset, size - inset],
        outline=(255, 255, 255, 18),
        width=max(1, size // 256),
    )
    img.paste(ring, (0, 0), ring)

    # Ghost sized by HEIGHT (FA ghost is taller than it is wide)
    ghost = ghost_rgba(int(size * safe_ratio))
    gw, gh = ghost.size
    cx = (size - gw) // 2
    cy = (size - gh) // 2

    # green halo
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    glow.paste(ghost, (cx, cy), ghost)
    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(2, size // 18)))
    img.paste(glow, (0, 0), glow)

    # ghost on top
    img.paste(ghost, (cx, cy), ghost)

    img.save(path, "PNG", optimize=True)


if __name__ == "__main__":
    make(192, 0.72, OUT / "icon-192.png")
    make(512, 0.72, OUT / "icon-512.png")
    # Maskable: keep logo in the safe center ~55% so circular/squircle masks don't clip it.
    make(512, 0.55, OUT / "icon-maskable-512.png")
    print("wrote 3 icons")
