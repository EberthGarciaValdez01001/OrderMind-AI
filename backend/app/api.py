from __future__ import annotations

import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .agents import orchestrator
from .agents.compose import SUPPORTED
from .config import get_settings
from .db import get_db
from .demo_cases import CASES_BY_ID, DEMO_CASES
from .models import Customer, Inventory, Order, Product
from .sie import (
    CHAT_MODEL,
    DOC_MODEL,
    EMBED_MODEL,
    GUARD_MODEL,
    OCR_MODEL,
    RERANK_MODEL,
    SIEGateway,
    STT_MODEL,
)

router = APIRouter(prefix="/api")
settings = get_settings()


def gateway(request: Request) -> SIEGateway:
    return request.app.state.gateway


# --------------------------------------------------------------------- models
class TextOrderIn(BaseModel):
    customer_id: str = settings.default_customer_id
    text: str
    language: str | None = None
    input_type: str = "text"


class DecisionIn(BaseModel):
    approver: str = "manager"
    note: str = ""


# ----------------------------------------------------------------- serializers
def product_dict(product: Product, inv: Inventory | None) -> dict:
    return {
        "code": product.code,
        "name": product.name,
        "name_hi": product.name_hi,
        "name_es": product.name_es,
        "aliases": product.aliases,
        "category": product.category,
        "unit": product.unit,
        "price_inr": product.price_inr,
        "pack_size": product.pack_size,
        "qty_available": inv.qty_available if inv else 0,
        "qty_reserved": inv.qty_reserved if inv else 0,
        "qty_free": inv.qty_free if inv else 0,
    }


def customer_dict(customer: Customer) -> dict:
    return {
        "id": customer.id,
        "name": customer.name,
        "language": customer.language,
        "phone": customer.phone,
        "credit_limit_inr": customer.credit_limit_inr,
        "outstanding_inr": customer.outstanding_inr,
        "available_credit_inr": round(
            customer.credit_limit_inr - customer.outstanding_inr, 2
        ),
        "approved": customer.approved,
        "max_line_qty": customer.max_line_qty,
    }


def order_summary(order: Order) -> dict:
    decision = (order.structured or {}).get("decision", {})
    return {
        "id": order.id,
        "customer_id": order.customer_id,
        "customer_name": order.customer.name if order.customer else "",
        "status": order.status,
        "input_type": order.input_type,
        "language": order.language,
        "total_inr": order.total_inr,
        "confidence_min": order.confidence_min,
        "primary_rule": decision.get("primary_rule"),
        "reason": decision.get("reason") or order.decision_reason,
        "created_at": order.created_at,
    }


def order_detail(order: Order) -> dict:
    payload = order_summary(order)
    payload.update(
        {
            "raw_text": order.raw_text,
            "message_out": order.message_out,
            "decision_reason": order.decision_reason,
            "structured": order.structured,
            "trace": order.trace,
            "approved_by": order.approved_by,
            "approved_at": order.approved_at,
            "items": [
                {
                    "requested_name": item.requested_name,
                    "product_code": item.product_code,
                    "product_name": item.product_name,
                    "quantity": item.quantity,
                    "unit": item.unit,
                    "unit_price_inr": item.unit_price_inr,
                    "line_total_inr": item.line_total_inr,
                    "match_confidence": item.match_confidence,
                    "match_status": item.match_status,
                    "stock_available": item.stock_available,
                    "stock_status": item.status,
                    "note": item.note,
                }
                for item in order.items
            ],
            "audit": [
                {
                    "step": log.step,
                    "payload": log.payload,
                    "created_at": log.created_at,
                }
                for log in sorted(order.audit_logs, key=lambda x: x.id)
            ],
        }
    )
    return payload


# -------------------------------------------------------------------- routes
@router.get("/health")
def health(request: Request):
    gw: SIEGateway = request.app.state.gateway
    return {
        "status": "ok",
        "mode": gw.mode,
        "currency": "INR",
        "languages": list(SUPPORTED),
        "models": {
            "extract_chat": CHAT_MODEL,
            "embed": EMBED_MODEL,
            "rerank": RERANK_MODEL,
            "ocr": OCR_MODEL,
            "pdf": DOC_MODEL,
            "speech": STT_MODEL,
            "guard": GUARD_MODEL,
        },
    }


@router.get("/catalog")
def catalog(db: Session = Depends(get_db)):
    inv = {i.product_code: i for i in db.query(Inventory).all()}
    return [product_dict(p, inv.get(p.code)) for p in db.query(Product).order_by(Product.code)]


@router.get("/customers")
def customers(db: Session = Depends(get_db)):
    return [customer_dict(c) for c in db.query(Customer).order_by(Customer.id)]


@router.post("/extract")
async def extract_only(request: Request, file: UploadFile = File(...)):
    """Text out of any file, using SIE. Used by the product app's intake.

    The product app is currency-agnostic here: it only asks for the text and
    builds its own order, so this endpoint stays small and reusable.
    """
    data = await file.read()
    if not data:
        raise HTTPException(400, "Empty file")

    name = (file.filename or "upload").lower()
    ctype = (file.content_type or "").lower()
    if name.endswith(".pdf") or ctype == "application/pdf":
        kind = "pdf"
    elif name.endswith((".png", ".jpg", ".jpeg", ".webp", ".heic")) or ctype.startswith("image"):
        kind = "image"
    elif name.endswith((".wav", ".mp3", ".m4a", ".ogg", ".webm")) or ctype.startswith("audio"):
        kind = "audio"
    else:
        kind = "text"

    if kind == "text":
        return {
            "text": data.decode("utf-8", "ignore").strip(),
            "model": "utf-8",
            "input_type": "text",
        }

    gw: SIEGateway = request.app.state.gateway
    if not gw.enabled:
        raise HTTPException(503, "SIE_API_KEY is not configured on the engine")

    try:
        if kind == "audio":
            result = gw.transcribe(
                data, file.filename or "note.wav", ctype or "audio/wav"
            )
        elif kind == "image":
            result = gw.ocr(data, file.filename or "chit.png")
        else:
            result = gw.pdf_to_markdown(data)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(502, f"SIE extraction failed: {exc}") from exc

    return {
        "text": result.get("text", ""),
        "model": result.get("model"),
        "input_type": kind,
    }


@router.get("/orders")
def list_orders(db: Session = Depends(get_db), limit: int = 50):    rows = db.query(Order).order_by(Order.created_at.desc()).limit(limit).all()
    return [order_summary(o) for o in rows]


@router.get("/orders/{order_id}")
def get_order(order_id: str, db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(404, "Order not found")
    return order_detail(order)


@router.post("/orders", status_code=201)
def create_order(
    body: TextOrderIn,
    request: Request,
    db: Session = Depends(get_db),
):
    if body.input_type not in ("text", "audio", "image", "pdf"):
        raise HTTPException(400, "Unsupported input_type")
    try:
        order = orchestrator.process_order(
            db,
            request.app.state.gateway,
            input_type=body.input_type,
            customer_id=body.customer_id,
            payload_text=body.text,
            language=body.language,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    return order_detail(order)


@router.post("/orders/upload", status_code=201)
async def upload_order(
    request: Request,
    file: UploadFile = File(...),
    customer_id: str = Form(settings.default_customer_id),
    language: str | None = Form(None),
    db: Session = Depends(get_db),
):
    data = await file.read()
    if not data:
        raise HTTPException(400, "Empty file")

    name = file.filename or "upload"
    suffix = Path(name).suffix.lower()
    content_type = (file.content_type or "").lower()
    if suffix in (".wav", ".mp3", ".m4a", ".ogg", ".webm") or content_type.startswith("audio"):
        input_type = "audio"
    elif suffix in (".png", ".jpg", ".jpeg", ".webp", ".heic") or content_type.startswith("image"):
        input_type = "image"
    elif suffix == ".pdf" or content_type == "application/pdf":
        input_type = "pdf"
    else:
        input_type = "text"

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored = upload_dir / f"{uuid.uuid4().hex}{suffix or '.bin'}"
    stored.write_bytes(data)

    try:
        order = orchestrator.process_order(
            db,
            request.app.state.gateway,
            input_type=input_type,
            customer_id=customer_id,
            file_bytes=data,
            filename=name,
            language=language,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    return order_detail(order)


@router.post("/orders/{order_id}/approve")
def approve_order(
    order_id: str, body: DecisionIn | None = None, db: Session = Depends(get_db)
):
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(404, "Order not found")
    try:
        orchestrator.approve(db, order, (body.approver if body else "manager"))
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    return order_detail(order)


@router.post("/orders/{order_id}/reject")
def reject_order(
    order_id: str, body: DecisionIn | None = None, db: Session = Depends(get_db)
):
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(404, "Order not found")
    try:
        orchestrator.reject(
            db,
            order,
            (body.approver if body else "manager"),
            (body.note if body else ""),
        )
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    return order_detail(order)


@router.post("/orders/{order_id}/register")
def register_order(order_id: str, db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(404, "Order not found")
    try:
        orchestrator.register(db, order)
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    return order_detail(order)


@router.get("/demo/cases")
def demo_cases():
    return [
        {
            "id": case["id"],
            "title": case["title"],
            "subtitle": case["subtitle"],
            "input_type": case["input_type"],
            "language": case["language"],
            "customer_id": case["customer_id"],
            "expected": case["expected"],
            "payload_text": case["payload_text"],
            "has_asset": bool(case.get("asset")),
        }
        for case in DEMO_CASES
    ]


@router.post("/demo/{case_id}/run", status_code=201)
def run_demo_case(case_id: str, request: Request, db: Session = Depends(get_db)):
    case = CASES_BY_ID.get(case_id)
    if case is None:
        raise HTTPException(404, "Unknown demo case")

    data = None
    filename = None
    asset = case.get("asset")
    if asset:
        path = Path(__file__).resolve().parent.parent / asset
        if path.exists():
            data = path.read_bytes()
            filename = path.name

    try:
        order = orchestrator.process_order(
            db,
            request.app.state.gateway,
            input_type=case["input_type"],
            customer_id=case["customer_id"],
            payload_text=case["payload_text"],
            file_bytes=data,
            filename=filename,
            language=case["language"],
            case=case,
            engine_hint="fixture" if data is None else None,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc

    detail = order_detail(order)
    detail["demo"] = {
        "case_id": case_id,
        "expected": case["expected"],
        "passed": order.status == case["expected"],
    }
    return detail


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    orders = db.query(Order).all()
    by_status: dict[str, int] = {}
    for order in orders:
        by_status[order.status] = by_status.get(order.status, 0) + 1

    matched = [
        item
        for order in orders
        for item in order.items
        if item.match_status == "matched"
    ]
    avg_conf = (
        round(sum(i.match_confidence for i in matched) / len(matched), 4) if matched else 0.0
    )
    return {
        "orders": len(orders),
        "by_status": by_status,
        "avg_match_confidence": avg_conf,
        "auto_selected_above_threshold": sum(
            1 for i in matched if i.match_confidence >= settings.match_auto_accept
        ),
    }
