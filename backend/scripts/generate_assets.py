"""Generate the demo assets: a handwritten chit, a PDF purchase order and a
Hindi voice note.

    .venv\\Scripts\\python backend/scripts/generate_assets.py

These are synthetic but real files, so the live SIE path (OCR, Docling,
Whisper) has something to read. The fixture text in demo_cases.py stays as the
offline fallback when SIE is not configured.
"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

FONT = Path("C:/Windows/Fonts/Nirmala.ttf")
FONT_BOLD = Path("C:/Windows/Fonts/NirmalaB.ttf")


def chit() -> Path:
    from PIL import Image, ImageDraw, ImageFilter, ImageFont

    path = ASSETS / "case_03_hi.png"
    width, height = 1200, 720
    img = Image.new("RGB", (width, height), (250, 249, 244))
    draw = ImageDraw.Draw(img)

    # paper grain
    for y in range(height):
        shade = 250 - (y * 3 // height)
        draw.line([(0, y), (width, y)], fill=(shade, shade - 1, shade - 6))

    heading_font = ImageFont.truetype(str(FONT_BOLD), 50)
    body_font = ImageFont.truetype(str(FONT), 68)

    draw.text((80, 55), "गुप्ता जनरल स्टोर", font=heading_font, fill=(25, 30, 40))
    draw.line([(80, 128), (1120, 128)], fill=(110, 110, 110), width=2)

    lines = [
        ("आटा 5 किलो x 4", 200),
        ("चीनी 1 किलो x 6", 330),
        ("टाटा नमक x 3", 460),
    ]
    for text, top in lines:
        layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.text((95, top), text, font=body_font, fill=(10, 20, 70, 255))
        layer = layer.rotate(-0.4, resample=Image.BICUBIC, center=(width // 2, top))
        layer = layer.filter(ImageFilter.GaussianBlur(0.25))
        img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")

    img.save(path)
    return path


def pdf() -> Path:
    from fpdf import FPDF

    path = ASSETS / "case_05_en.pdf"
    doc = FPDF()
    doc.add_page()
    doc.set_font("Helvetica", "B", 18)
    doc.cell(0, 12, "PURCHASE ORDER PO-8841", new_x="LMARGIN", new_y="NEXT")
    doc.set_font("Helvetica", "", 11)
    doc.cell(0, 8, "Buyer: Gupta General Store", new_x="LMARGIN", new_y="NEXT")
    doc.cell(0, 8, "Delivery: 06 Dec, 10:00", new_x="LMARGIN", new_y="NEXT")
    doc.cell(0, 8, "GSTIN: 27AABCU9603R1ZM", new_x="LMARGIN", new_y="NEXT")
    doc.ln(6)
    doc.set_font("Helvetica", "B", 11)
    doc.cell(0, 8, "Items", new_x="LMARGIN", new_y="NEXT")
    doc.set_font("Helvetica", "", 11)
    rows = [
        "1. Maggi 12 pack - 40 cartons",
        "2. Tata Salt 1 kg - 6 bags",
    ]
    for row in rows:
        doc.cell(0, 8, row, new_x="LMARGIN", new_y="NEXT")
    doc.ln(4)
    doc.cell(0, 8, "Please deliver to the store before 10:00.", new_x="LMARGIN", new_y="NEXT")
    doc.output(str(path))
    return path


async def audio() -> Path:
    import edge_tts

    path = ASSETS / "case_02_hi.mp3"
    communicate = edge_tts.Communicate(
        "मुझे पांच किलो आटा और दो लीटर अमूल घी चाहिए",
        "hi-IN-SwaraNeural",
    )
    await communicate.save(str(path))
    return path


def main() -> int:
    produced = [chit(), pdf()]
    try:
        produced.append(asyncio.run(audio()))
    except Exception as exc:  # noqa: BLE001
        print(f"[WARN] audio not generated: {type(exc).__name__}: {exc}")
        print("       the demo still runs in fixture mode; add the mp3 manually")

    for path in produced:
        print(f"[OK] {path.relative_to(ROOT)}  {path.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
