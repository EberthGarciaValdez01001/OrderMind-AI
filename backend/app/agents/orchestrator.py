"""Order orchestration.

One entry point runs the whole flow and records every step, so the dashboard
can replay the agent's reasoning: what came in, what was read, what matched,
which rule fired and what was sent.
"""

from __future__ import annotations

import time
from typing import Any

from sqlalchemy.orm import Session

from ..models import AuditLog, Customer, Order, OrderItem
from ..sie import SIEGateway
from . import compose, decision as decision_mod, matching

_SAFE_FALLBACK = {
    "en": "Thanks, we received your message. A team member will review it and reply shortly.",
    "hi": "धन्यवाद, हमें आपका संदेश मिला। हमारी टीम इसे देखकर जल्द जवाब देगी।",
    "es": "Gracias, recibimos tu mensaje. Una persona del equipo lo revisará y te responderá en breve.",
}


def _next_order_id(db: Session) -> str:
    return f"ORD-{db.query(Order).count() + 1:04d}"


def process_order(
    db: Session,
    gateway: SIEGateway,
    *,
    input_type: str,
    customer_id: str,
    payload_text: str | None = None,
    file_bytes: bytes | None = None,
    filename: str | None = None,
    language: str | None = None,
    case: dict | None = None,
    engine_hint: str | None = None,
) -> Order:
    customer = db.get(Customer, customer_id)
    if customer is None:
        raise ValueError(f"Unknown customer {customer_id}")

    order_id = _next_order_id(db)
    lang = language or (case or {}).get("language") or customer.language or "en"
    trace: list[dict] = []

    def step(name: str, status: str, summary: str, data: Any = None, elapsed: float = 0.0):
        trace.append(
            {
                "step": name,
                "status": status,
                "summary": summary,
                "data": data,
                "elapsed_ms": round(elapsed * 1000, 1),
            }
        )

    # ---------------------------------------------------------------- intake
    t0 = time.perf_counter()
    engine = engine_hint or ("fixture" if not gateway.enabled else "sie")
    source_text = ""
    intake_model = ""
    if file_bytes and gateway.enabled and input_type in ("audio", "image", "pdf"):
        if input_type == "audio":
            result = gateway.transcribe(file_bytes, filename or "note.wav")
        elif input_type == "image":
            result = gateway.ocr(file_bytes, filename or "chit.png")
        else:
            result = gateway.pdf_to_markdown(file_bytes)
        source_text = result["text"]
        intake_model = result.get("model", "")
        engine = "sie"
    else:
        source_text = payload_text or (case or {}).get("payload_text") or ""
        intake_model = engine_hint or ("fixture" if not gateway.enabled else "text")
    step(
        "ingest",
        "ok" if source_text else "error",
        f"{input_type} input read via {intake_model or engine}",
        {
            "input_type": input_type,
            "engine": engine,
            "model": intake_model,
            "text": source_text,
            "asset": (case or {}).get("asset"),
        },
        time.perf_counter() - t0,
    )

    # ------------------------------------------------------------- extraction
    t0 = time.perf_counter()
    extraction = gateway.extract_items(source_text, lang)
    raw_items = extraction.get("items", [])
    step(
        "extract",
        "ok" if raw_items else "error",
        f"{len(raw_items)} line item(s) extracted",
        {"model": extraction.get("model"), "items": raw_items},
        time.perf_counter() - t0,
    )

    if not raw_items:
        raw_items = [
            {
                "requested_name": source_text[:80] or "unreadable message",
                "quantity": None,
                "unit": "",
            }
        ]

    # --------------------------------------------------------------- matching
    t0 = time.perf_counter()
    matched = matching.match_items(db, gateway, raw_items, customer)
    step(
        "match",
        "ok",
        f"{sum(1 for i in matched if i['match_status'] == 'matched')}/{len(matched)} lines matched",
        {
            "items": [
                {
                    "requested": i["requested_name"],
                    "status": i["match_status"],
                    "confidence": i["match_confidence"],
                    "candidates": i["candidates"][:3],
                }
                for i in matched
            ]
        },
        time.perf_counter() - t0,
    )

    # --------------------------------------------------------------- decision
    t0 = time.perf_counter()
    verdict = decision_mod.decide(matched, customer)
    step(
        "decide",
        "ok",
        f"{verdict['status']} · {verdict['primary_rule']}",
        verdict,
        time.perf_counter() - t0,
    )

    # ---------------------------------------------------------------- message
    t0 = time.perf_counter()
    message = compose.customer_message(lang, order_id, customer, matched, verdict)
    guard = gateway.guard(message, lang)
    if not guard.get("allowed", True):
        message = _SAFE_FALLBACK.get(lang, _SAFE_FALLBACK["en"])
        verdict["status"] = "held"
        verdict["violations"].append(
            {"rule": "guard_blocked", "detail": guard.get("reason", "guard rejected message")}
        )
        verdict["requires_human"] = True
    step(
        "compose",
        "ok",
        f"outbound message written in {lang}",
        {"language": lang, "message": message, "guard": guard},
        time.perf_counter() - t0,
    )

    # ---------------------------------------------------------------- persist
    confidences = [i["match_confidence"] for i in matched if i["match_status"] == "matched"]
    structured = {
        "order_id": order_id,
        "customer": {"customer_id": customer.id, "name": customer.name},
        "language": lang,
        "input_type": input_type,
        "items": [
            {
                "requested_name": i["requested_name"],
                "product_id": i["product_code"],
                "product_name": i["product_name"],
                "quantity": i["fulfilled_qty"],
                "requested_quantity": i["requested_qty"],
                "unit": i["unit"],
                "match_confidence": i["match_confidence"],
                "match_status": i["match_status"],
                "unit_price_inr": i["unit_price_inr"],
                "line_total_inr": i["line_total_inr"],
                "stock_available": i["stock_available"],
                "stock_status": i["stock_status"],
            }
            for i in matched
        ],
        "inventory_check": {
            "all_available": all(i["stock_status"] == "ok" for i in matched),
            "partial": any(i["stock_status"] != "ok" for i in matched),
        },
        "decision": {
            "status": verdict["status"],
            "reason": verdict["reason"],
            "primary_rule": verdict["primary_rule"],
            "violations": verdict["violations"],
        },
        "total_inr": verdict["total_inr"],
        "currency": "INR",
        "human_approval_required": verdict["requires_human"],
        "message": message,
        "guard": guard,
    }

    order = Order(
        id=order_id,
        customer_id=customer.id,
        status=verdict["status"],
        input_type=input_type,
        language=lang,
        raw_text=source_text,
        total_inr=verdict["total_inr"],
        decision_reason=compose.internal_note(verdict),
        confidence_min=round(min(confidences), 4) if confidences else 0.0,
        requires_human=verdict["requires_human"],
        message_out=message,
        structured=structured,
        trace=trace,
    )
    db.add(order)
    db.flush()

    for item in matched:
        db.add(
            OrderItem(
                order_id=order.id,
                requested_name=item["requested_name"],
                product_code=item["product_code"],
                product_name=item["product_name"],
                quantity=item["fulfilled_qty"],
                unit=item["unit"],
                unit_price_inr=item["unit_price_inr"],
                line_total_inr=item["line_total_inr"],
                match_confidence=item["match_confidence"],
                match_status=item["match_status"],
                stock_available=item["stock_available"],
                status=item["stock_status"],
                note=item["note"],
            )
        )

    for entry in trace:
        db.add(
            AuditLog(
                order_id=order.id,
                step=entry["step"],
                payload={"status": entry["status"], "summary": entry["summary"], "data": entry["data"]},
            )
        )

    db.commit()
    db.refresh(order)
    return order


def approve(db: Session, order: Order, approver: str = "manager") -> Order:
    if order.status not in ("pending_approval", "partial_pending_approval"):
        raise ValueError(f"Order {order.id} is {order.status} and cannot be approved")

    from ..models import Inventory
    from datetime import datetime, timezone

    for item in order.items:
        if not item.product_code or item.quantity <= 0:
            continue
        inv = db.get(Inventory, item.product_code)
        if inv is None:
            continue
        inv.qty_available -= int(item.quantity)
        inv.qty_available = max(0, inv.qty_available)

    customer = db.get(Customer, order.customer_id)
    customer.outstanding_inr += order.total_inr

    order.status = "approved"
    order.approved_at = datetime.now(timezone.utc)
    order.approved_by = approver
    db.add(
        AuditLog(
            order_id=order.id,
            step="approve",
            payload={"approver": approver, "total_inr": order.total_inr},
        )
    )
    db.commit()
    db.refresh(order)
    return order


def reject(db: Session, order: Order, approver: str = "manager", note: str = "") -> Order:
    if order.status in ("approved", "registered", "rejected"):
        raise ValueError(f"Order {order.id} is {order.status} and cannot be rejected")
    order.status = "rejected"
    order.approved_by = approver
    db.add(
        AuditLog(
            order_id=order.id,
            step="reject",
            payload={"approver": approver, "note": note},
        )
    )
    db.commit()
    db.refresh(order)
    return order


def register(db: Session, order: Order) -> Order:
    if order.status != "approved":
        raise ValueError("Only approved orders can be registered")
    order.status = "registered"
    db.add(AuditLog(order_id=order.id, step="register", payload={"total_inr": order.total_inr}))
    db.commit()
    db.refresh(order)
    return order
