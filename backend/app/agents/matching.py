"""Product matching: lexical prefilter -> semantic score -> confidence.

Confidence is deliberately explainable: the agent reports which catalogue
entries competed and how far apart they were. Anything below the configured
threshold is never auto-selected.
"""

from __future__ import annotations

import math
import re
import unicodedata

from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import Customer, Inventory, Order, OrderItem, Product
from ..sie import SIEGateway

_VAGUE_HINTS = (
    "usual",
    "regular order",
    "same as last",
    "same as last week",
    "the usual",
    "lo de siempre",
    "de siempre",
    "como siempre",
    "हमेशा",
    "रोज",
    "रोज़",
)


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = re.sub(r"(\d+)\s*(?:litres?|liters?|ltrs?|l)\b", r"\1l", text)
    text = re.sub(r"(\d+)\s*(?:kgs?|kilos?|kilograms?)\b", r"\1kg", text)
    text = re.sub(r"(\d+)\s*(?:gms?|grams?|g)\b", r"\1g", text)
    return re.sub(r"[^a-z0-9\u0900-\u097f]+", " ", text).strip()


def _tokens(text: str) -> set[str]:
    return {t for t in _fold(text).split() if t}


def _lexical(query: str, texts: list[str]) -> float:
    q = _tokens(query)
    if not q:
        return 0.0
    best = 0.0
    for text in texts:
        t = _tokens(text)
        if not t:
            continue
        inter = len(q & t)
        jaccard = inter / len(q | t)
        if inter and len(q) >= 2 and q <= t:
            jaccard = max(jaccard, 0.55 + 0.45 * inter / max(len(t), 1))
        best = max(best, jaccard)
    return min(best, 1.0)


def _cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if not na or not nb:
        return 0.0
    return dot / (na * nb)


def _product_texts(product: Product) -> list[str]:
    return [
        product.name,
        product.name_hi,
        product.name_es,
        product.code,
        *[a for a in (product.aliases or []) if a],
    ]


def _doc(product: Product) -> str:
    parts = [product.name, product.name_hi, product.name_es, *product.aliases]
    return " | ".join(p for p in parts if p)


def _history_products(db: Session, customer_id: str, limit: int = 5) -> list[Product]:
    rows = (
        db.query(OrderItem.product_code)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            Order.customer_id == customer_id,
            OrderItem.product_code.isnot(None),
            Order.status.in_(("approved", "registered", "pending_approval")),
        )
        .order_by(Order.created_at.desc())
        .limit(30)
        .all()
    )
    codes: list[str] = []
    for (code,) in rows:
        if code and code not in codes:
            codes.append(code)
        if len(codes) >= limit:
            break
    if not codes:
        return []
    found = db.query(Product).filter(Product.code.in_(codes)).all()
    order = {code: i for i, code in enumerate(codes)}
    return sorted(found, key=lambda p: order.get(p.code, 999))


def _inventory(db: Session) -> dict[str, Inventory]:
    return {inv.product_code: inv for inv in db.query(Inventory).all()}


def match_items(
    db: Session,
    gateway: SIEGateway,
    requested: list[dict],
    customer: Customer,
) -> list[dict]:
    settings = get_settings()
    products = db.query(Product).all()
    inventory = _inventory(db)
    history = _history_products(db, customer.id)

    texts_by_code = {p.code: _product_texts(p) for p in products}
    docs_by_code = {p.code: _doc(p) for p in products}
    products_by_code = {p.code: p for p in products}

    query_vectors: list[list[float]] = []
    doc_vectors: dict[str, list[float]] = {}
    if gateway.enabled and requested:
        try:
            query_vectors = gateway.embed(
                [r.get("requested_name", "") for r in requested], is_query=True
            )
            doc_vectors = dict(
                zip(
                    docs_by_code.keys(),
                    gateway.embed(list(docs_by_code.values())),
                )
            )
        except Exception:  # noqa: BLE001 - semantic layer is optional
            query_vectors, doc_vectors = [], {}

    results: list[dict] = []
    for idx, req in enumerate(requested):
        name = (req.get("requested_name") or "").strip()
        quantity = req.get("quantity")
        unit = (req.get("unit") or "").strip()
        confidence = 0.0
        candidates: list[dict] = []
        note = ""
        chosen: Product | None = None

        # 1) Smart Order Memory: vague references resolved from history.
        if history and any(h in name.lower() for h in _VAGUE_HINTS):
            hint_tokens = _tokens(name) - {
                "usual", "regular", "same", "last", "week", "the", "lo", "de",
                "siempre", "order", "my",
            }
            pool = history
            if hint_tokens:
                filtered = [
                    p for p in history
                    if hint_tokens & (_tokens(p.name) | _tokens(" ".join(p.aliases)))
                ]
                pool = filtered or history
            if len(pool) == 1:
                chosen = pool[0]
                confidence = 0.92
                note = "matched from this customer's order history"
            else:
                confidence = 0.5
                note = "several products from history could match"

        # 2) Normal lexical + semantic scoring.
        if chosen is None:
            scored = []
            for product in products:
                lex = _lexical(name, texts_by_code[product.code])
                sem = 0.0
                if doc_vectors and query_vectors:
                    cos = _cosine(query_vectors[idx], doc_vectors[product.code])
                    sem = max(0.0, min(1.0, (cos - 0.30) / 0.50))
                final = max(lex, 0.85 * sem)
                if final > 0.08:
                    scored.append((final, product))
            scored.sort(key=lambda pair: pair[0], reverse=True)
            top = scored[:5]

            if top:
                confidence = round(top[0][0], 4)
                candidates = [
                    {
                        "code": p.code,
                        "name": p.name,
                        "category": p.category,
                        "confidence": round(score, 4),
                        "unit_price_inr": p.price_inr,
                    }
                    for score, p in top
                ]
                if gateway.enabled and len(top) > 1:
                    try:
                        rerank = gateway.rerank(
                            name, [docs_by_code[p.code] for _, p in top]
                        )
                        for i, score in enumerate(rerank):
                            candidates[i]["rerank_logit"] = round(score, 3)
                    except Exception:  # noqa: BLE001
                        pass

            low = settings.match_low_confidence
            gap_limit = settings.match_ambiguity_gap
            second = top[1][0] if len(top) > 1 else 0.0
            gap = confidence - second

            if not top:
                status = "unmatched"
                note = note or "no catalogue entry crossed the confidence floor"
            elif confidence < low:
                if len(top) > 1 and second >= 0.35 and gap < gap_limit:
                    status = "ambiguous"
                    note = note or "multiple plausible matches, needs confirmation"
                else:
                    status = "unmatched"
                    note = note or "no catalogue entry crossed the confidence floor"
            elif confidence < settings.match_auto_accept and gap < gap_limit:
                status = "ambiguous"
                note = note or "top matches are too close to auto-select"
            else:
                status = "matched"
                chosen = top[0][1]
        else:
            status = "matched"
            candidates = [
                {
                    "code": chosen.code,
                    "name": chosen.name,
                    "confidence": confidence,
                    "unit_price_inr": chosen.price_inr,
                }
            ]

        if status == "matched" and not any(c["code"] == chosen.code for c in candidates):
            candidates.insert(
                0,
                {
                    "code": chosen.code,
                    "name": chosen.name,
                    "category": chosen.category,
                    "confidence": confidence,
                    "unit_price_inr": chosen.price_inr,
                },
            )

        # An ambiguous "oil" should not offer ghee as an option: keep the
        # candidates that share the top candidate's category.
        if status == "ambiguous" and candidates:
            top_category = candidates[0].get("category")
            same = [c for c in candidates if c.get("category") == top_category]
            if same:
                candidates = same

        if quantity is None:
            status = "missing_quantity"
            note = note or "quantity was not stated"

        inv = inventory.get(chosen.code) if chosen else None
        available = inv.qty_free if inv else 0
        requested_qty = float(quantity) if quantity is not None else 0.0
        fulfilled = requested_qty
        stock_status = "ok"
        if chosen and requested_qty > available:
            fulfilled = float(available)
            stock_status = "insufficient" if available > 0 else "out"

        price = chosen.price_inr if chosen else 0.0
        results.append(
            {
                "requested_name": name,
                "quantity": quantity,
                "unit": unit or (chosen.unit if chosen else ""),
                "product_code": chosen.code if chosen else None,
                "product_name": chosen.name if chosen else "",
                "unit_price_inr": price,
                "requested_qty": requested_qty,
                "fulfilled_qty": fulfilled,
                "line_total_inr": round(fulfilled * price, 2),
                "match_confidence": round(confidence, 4),
                "match_status": status,
                "candidates": candidates,
                "stock_available": available,
                "stock_status": stock_status,
                "note": note,
            }
        )

    return results
