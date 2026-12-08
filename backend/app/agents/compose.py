"""Outbound messages.

Facts (quantities, prices, limits) come from the deterministic layer and are
inserted as literals. The model is never asked to compute or restate a number,
so a hallucinated price cannot reach a customer.
"""

from __future__ import annotations

from ..models import Customer

SUPPORTED = ("en", "hi", "es")


def _qty(value: float) -> str:
    return str(int(value)) if float(value).is_integer() else f"{value:g}"


def _lines(items: list[dict], fulfilled: bool) -> str:
    parts = []
    for item in items:
        if item["match_status"] != "matched":
            continue
        qty = item["fulfilled_qty"] if fulfilled else item["requested_qty"]
        if fulfilled and qty <= 0:
            continue
        parts.append(f"{_qty(qty)} × {item['product_name']}")
    return ", ".join(parts)


def _options(violation: dict) -> str:
    return " / ".join(violation.get("options", [])[:3])


def _reason(language: str, violation: dict) -> str:
    rule = violation["rule"]
    product = violation.get("product", "")
    if rule == "ambiguous_match":
        opts = _options(violation)
        return {
            "en": f"which one did you mean: {opts}?",
            "hi": f"आपका मतलब कौन सा है: {opts}?",
            "es": f"¿cuál quisiste decir: {opts}?",
        }[language]
    if rule == "unmatched_product":
        return {
            "en": f"we could not find '{product}' in our catalogue",
            "hi": f"हमें '{product}' हमारी सूची में नहीं मिला",
            "es": f"no encontramos '{product}' en nuestro catálogo",
        }[language]
    if rule == "missing_quantity":
        return {
            "en": f"how many units of '{product}' do you need?",
            "hi": f"आपको '{product}' की कितनी मात्रा चाहिए?",
            "es": f"¿cuántas unidades de '{product}' necesitas?",
        }[language]
    if rule == "customer_blocked":
        return {
            "en": "your account is not approved for orders yet",
            "hi": "आपका खाता अभी ऑर्डर के लिए स्वीकृत नहीं है",
            "es": "tu cuenta aún no está aprobada para pedidos",
        }[language]
    if rule == "line_limit":
        return {
            "en": (
                f"the quantity for {product} is above your per-line limit "
                f"({violation.get('limit')}) and needs a manager"
            ),
            "hi": (
                f"{product} की मात्रा आपकी प्रति-लाइन सीमा "
                f"({violation.get('limit')}) से अधिक है"
            ),
            "es": (
                f"la cantidad de {product} supera tu límite por línea "
                f"({violation.get('limit')})"
            ),
        }[language]
    if rule == "credit_limit":
        return {
            "en": "this order exceeds your available credit",
            "hi": "यह ऑर्डर आपकी उपलब्ध क्रेडिट सीमा से अधिक है",
            "es": "este pedido supera tu crédito disponible",
        }[language]
    if rule == "insufficient_stock":
        return {
            "en": (
                f"{product}: only {violation.get('available')} available "
                f"of {violation.get('requested')} requested"
            ),
            "hi": (
                f"{product}: मांगे गए {violation.get('requested')} में से "
                f"केवल {violation.get('available')} उपलब्ध हैं"
            ),
            "es": (
                f"{product}: solo hay {violation.get('available')} de "
                f"{violation.get('requested')} solicitados"
            ),
        }[language]
    return {
        "en": "a commercial rule needs a human review",
        "hi": "एक नियम के कारण मानव समीक्षा आवश्यक है",
        "es": "una regla comercial requiere revisión humana",
    }[language]


def customer_message(
    language: str,
    order_id: str,
    customer: Customer,
    items: list[dict],
    decision: dict,
) -> str:
    lang = language if language in SUPPORTED else "en"
    status = decision["status"]
    total = decision["total_inr"]
    name = customer.name
    violations = decision.get("violations", [])

    if status == "clarification_needed":
        reason = _reason(lang, violations[0]) if violations else ""
        return {
            "en": f"Hi {name}, I need one detail before I can process {order_id}: {reason}",
            "hi": f"नमस्ते {name}, {order_id} आगे बढ़ाने से पहले एक जानकारी चाहिए: {reason}",
            "es": f"Hola {name}, necesito un dato antes de procesar {order_id}: {reason}",
        }[lang]

    if status == "held":
        reason = _reason(lang, violations[0]) if violations else ""
        return {
            "en": (
                f"Hi {name}, order {order_id} is on hold: {reason}. "
                "Our team will call you to sort it out."
            ),
            "hi": (
                f"नमस्ते {name}, ऑर्डर {order_id} रोका गया है: {reason}। "
                "हमारी टीम आपसे संपर्क करेगी।"
            ),
            "es": (
                f"Hola {name}, el pedido {order_id} está en espera: {reason}. "
                "Nuestro equipo te contactará."
            ),
        }[lang]

    if status == "partial_pending_approval":
        available = _lines(items, fulfilled=True)
        backorder = [
            f"{_qty(i['requested_qty'])} × {i['product_name']}"
            for i in items
            if i["match_status"] == "matched" and i["stock_status"] in ("insufficient", "out")
        ]
        missing = ", ".join(backorder)
        return {
            "en": (
                f"Hi {name}, for {order_id} we can ship today: {available}. "
                f"On backorder: {missing}. Total for today ₹{total:,.0f}. "
                "Reply YES to approve."
            ),
            "hi": (
                f"नमस्ते {name}, {order_id} में आज भेज सकते हैं: {available}। "
                f"बैकऑर्डर पर: {missing}। आज का कुल ₹{total:,.0f}। "
                "स्वीकृति के लिए YES लिखें।"
            ),
            "es": (
                f"Hola {name}, de {order_id} podemos enviar hoy: {available}. "
                f"En espera: {missing}. Total de hoy ₹{total:,.0f}. "
                "Responde SÍ para aprobar."
            ),
        }[lang]

    lines = _lines(items, fulfilled=False)
    return {
        "en": (
            f"Hi {name}, we received {order_id}: {lines}. "
            f"Total ₹{total:,.0f}. Our team will confirm it shortly."
        ),
        "hi": (
            f"नमस्ते {name}, हमें {order_id} मिला: {lines}। "
            f"कुल ₹{total:,.0f}। हमारी टीम जल्द पुष्टि करेगी।"
        ),
        "es": (
            f"Hola {name}, recibimos {order_id}: {lines}. "
            f"Total ₹{total:,.0f}. Nuestro equipo lo confirmará en breve."
        ),
    }[lang]


def internal_note(decision: dict) -> str:
    if not decision.get("violations"):
        return decision["reason"]
    bullets = "; ".join(v["detail"] for v in decision["violations"])
    return f"{decision['reason']} {bullets}"
