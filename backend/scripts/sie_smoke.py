"""Smoke-test every SIE capability OrderMind depends on.

Run this first, before building anything else:

    set SIE_API_KEY=sk-sie-...
    .venv\\Scripts\\python backend\\scripts\\sie_smoke.py

Optional arguments exercise the media paths:

    ... sie_smoke.py --audio path\to\note.wav --image path\to\chit.png --pdf path\to\po.pdf

Anything skipped is printed as SKIP, never as a failure.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from app.config import get_settings  # noqa: E402
from app.sie import (  # noqa: E402
    CHAT_MODEL,
    EMBED_MODEL,
    OCR_MODEL,
    RERANK_MODEL,
    SIEGateway,
)


def timed(label: str, fn):
    start = time.perf_counter()
    try:
        value = fn()
        elapsed = (time.perf_counter() - start) * 1000
        print(f"[OK]   {label:<34} {elapsed:8.0f} ms")
        return value
    except Exception as exc:  # noqa: BLE001
        elapsed = (time.perf_counter() - start) * 1000
        print(f"[FAIL] {label:<34} {elapsed:8.0f} ms  {type(exc).__name__}: {exc}")
        return None


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio")
    parser.add_argument("--image")
    parser.add_argument("--pdf")
    args = parser.parse_args()

    settings = get_settings()
    if settings.mock_mode:
        print("SIE_API_KEY is empty. Set it in .env or the environment first.")
        return 2

    gateway = SIEGateway(settings)
    print(f"\nSIE smoke test · {settings.sie_base_url}\n")

    emb = timed(
        f"encode · {EMBED_MODEL}",
        lambda: gateway.embed(["amul ghee one litre", "tata salt"], is_query=True),
    )
    if emb:
        print(f"       vectors: {len(emb)} x {len(emb[0])} dims")

    rerank = timed(
        f"score · {RERANK_MODEL}",
        lambda: gateway.rerank(
            "chai patti 500 gram",
            ["Tata Tea Premium 500 g", "Surf Excel Detergent 1 kg"],
        ),
    )
    if rerank:
        print(f"       scores: {[round(x, 3) for x in rerank]}")

    extraction = timed(
        f"extract · {CHAT_MODEL}",
        lambda: gateway.extract_items(
            "मुझे पांच किलो आटा और दो लीटर अमूल घी चाहिए", "hi"
        ),
    )
    if extraction:
        print(f"       {json.dumps(extraction['items'], ensure_ascii=False)}")

    guard = timed(
        "guard · Qwen3Guard",
        lambda: gateway.guard(
            "Hi Sharma Kirana Store, we received ORD-0001: 10 x Maggi. Total ₹2390.",
            "en",
        ),
    )
    if guard:
        print(f"       {guard}")

    if args.audio:
        result = timed("speech · whisper-large-v3-turbo", lambda: gateway.transcribe(
            Path(args.audio).read_bytes(), Path(args.audio).name
        ))
        if result:
            print(f"       {result['text'][:160]}")
    else:
        print("[SKIP] speech · pass --audio <file>")

    if args.image:
        result = timed(f"ocr · {OCR_MODEL}", lambda: gateway.ocr(
            Path(args.image).read_bytes(), Path(args.image).name
        ))
        if result:
            print(f"       {result['text'][:160]}")
    else:
        print("[SKIP] ocr · pass --image <file>")

    if args.pdf:
        result = timed("pdf · docling", lambda: gateway.pdf_to_markdown(
            Path(args.pdf).read_bytes()
        ))
        if result:
            print(f"       {result['text'][:160]}")
    else:
        print("[SKIP] pdf · pass --pdf <file>")

    gateway.close()
    print()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
