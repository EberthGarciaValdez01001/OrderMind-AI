"""Measure the agent on the bundled demo set. No invented numbers.

    .venv\\Scripts\\python backend\\scripts\\evaluate.py --reset

The demo set is small, so treat the result as a regression check, not as a
benchmark. Re-run it in SIE mode (with SIE_API_KEY set) to get the numbers for
the pitch and put those in the README.
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

from app.agents.orchestrator import process_order  # noqa: E402
from app.config import get_settings  # noqa: E402
from app.db import Base, SessionLocal, engine  # noqa: E402
from app.demo_cases import DEMO_CASES  # noqa: E402
from app.seed_data import seed  # noqa: E402
from app.sie import SIEGateway  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()

    if args.reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    seed(db)
    gateway = SIEGateway(get_settings())
    print(f"\nOrderMind AI evaluation · mode={gateway.mode}\n")
    print(f"{'case':<9}{'status':<8}{'lines':<8}{'qty':<8}{'latency':<10}")

    expected_total = 0
    identified_total = 0
    qty_total = 0
    status_ok = 0
    latencies: list[float] = []

    for case in DEMO_CASES:
        expected = {(code, int(qty)) for code, qty in case.get("expected_items", [])}
        data = None
        filename = None
        if case.get("asset"):
            asset_path = ROOT / case["asset"]
            if asset_path.exists():
                data = asset_path.read_bytes()
                filename = asset_path.name
        t0 = time.perf_counter()
        order = process_order(
            db,
            gateway,
            input_type=case["input_type"],
            customer_id=case["customer_id"],
            payload_text=case["payload_text"],
            file_bytes=data,
            filename=filename,
            language=case["language"],
            case=case,
            engine_hint="fixture" if data is None else None,
        )
        latency = (time.perf_counter() - t0) * 1000
        latencies.append(latency)

        actual = {
            (i["product_id"], int(i["requested_quantity"]))
            for i in (order.structured or {}).get("items", [])
            if i["match_status"] == "matched" and i["product_id"]
        }

        expected_codes = {code for code, _ in expected}
        actual_codes = {code for code, _ in actual}
        identified = len(expected_codes & actual_codes)
        correct_qty = len(expected & actual)
        status_pass = order.status == case["expected"]

        expected_total += len(expected)
        identified_total += identified
        qty_total += correct_qty
        status_ok += 1 if status_pass else 0

        label = "abstain" if not expected else f"{identified}/{len(expected)}"
        qty_label = "—" if not expected else f"{correct_qty}/{len(expected)}"
        print(
            f"{case['id']:<9}"
            f"{'PASS' if status_pass else 'FAIL':<8}"
            f"{label:<8}"
            f"{qty_label:<8}"
            f"{latency:>7.0f} ms"
        )
        if not status_pass:
            print(f"         expected {case['expected']}, got {order.status}")

    n = len(DEMO_CASES)
    avg = sum(latencies) / n if n else 0
    print("\n--- summary ---")
    print(f"end-to-end outcomes   {status_ok}/{n}")
    print(f"line items identified {identified_total}/{expected_total}")
    print(f"exact quantity match  {qty_total}/{expected_total}")
    print(f"avg processing time   {avg:.0f} ms")
    print("\nRun with SIE_API_KEY set to measure the live models.")

    gateway.close()
    db.close()
    return 0 if status_ok == n else 1


if __name__ == "__main__":
    raise SystemExit(main())
