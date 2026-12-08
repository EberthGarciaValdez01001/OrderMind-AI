"""Run every demo case end to end from the command line.

    .venv\\Scripts\\python backend\\scripts\\run_demo.py
    .venv\\Scripts\\python backend\\scripts\\run_demo.py --assert

`--assert` fails with exit code 1 if any case does not reach the expected
status, which is what CI and the final pre-submission check should use.
"""

from __future__ import annotations

import argparse
import sys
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

STATUS_LABEL = {
    "pending_approval": "READY",
    "partial_pending_approval": "PARTIAL",
    "clarification_needed": "ASKS",
    "held": "HELD",
    "approved": "APPROVED",
    "rejected": "REJECTED",
}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--assert", dest="check", action="store_true")
    parser.add_argument("--reset", action="store_true", help="drop and rebuild the demo database")
    args = parser.parse_args()

    settings = get_settings()
    if args.reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed(db)
    gateway = SIEGateway(settings)

    print(f"\nOrderMind AI · mode={gateway.mode} · currency=INR\n")
    failures = 0
    for case in DEMO_CASES:
        data = None
        filename = None
        if case.get("asset"):
            path = ROOT / case["asset"]
            if path.exists():
                data = path.read_bytes()
                filename = path.name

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
        passed = order.status == case["expected"]
        failures += 0 if passed else 1
        mark = "PASS" if passed else "FAIL"
        print(
            f"[{mark}] {case['id']} {case['title'][:34]:<34} "
            f"{STATUS_LABEL.get(order.status, order.status):<8} "
            f"conf={order.confidence_min:.2f} total=₹{order.total_inr:,.0f}"
        )
        print(f"       {order.message_out}")
        print()

    gateway.close()
    db.close()

    if args.check and failures:
        print(f"{failures} case(s) did not reach the expected status")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
