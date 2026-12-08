"""Deterministic fallback parser used in mock mode.

It is intentionally simple: enough to turn a messy order line into
(requested_name, quantity, unit) so the rest of the pipeline can be tested
without a network call. In real mode the LLM/SIE extraction path replaces it.
"""

from __future__ import annotations

import re
import unicodedata

NUMBER_WORDS = {
    # English
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11,
    "twelve": 12, "fifteen": 15, "twenty": 20, "thirty": 30,
    # Hindi
    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
    "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "बारह": 12,
    "पंद्रह": 15, "बीस": 20, "तीस": 30,
    # Spanish
    "uno": 1, "una": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5,
    "seis": 6, "siete": 7, "ocho": 8, "nueve": 9, "diez": 10,
    "doce": 12, "quince": 15, "veinte": 20, "treinta": 30,
}

UNIT_ALIASES = {
    "kg": "kg", "kgs": "kg", "kilo": "kg", "kilos": "kg", "kilogram": "kg",
    "kilograms": "kg", "किलो": "kg", "किलोग्राम": "kg", "किलो.": "kg",
    "litre": "litre", "litres": "litre", "liter": "litre", "liters": "litre",
    "ltr": "litre", "l": "litre", "लीटर": "litre", "लिटर": "litre",
    "litro": "litre", "litros": "litre",
    "carton": "carton", "cartons": "carton", "caja": "carton", "cajas": "carton",
    "box": "box", "boxes": "box", "बॉक्स": "box",
    "bag": "bag", "bags": "bag", "बोरी": "bag", "sack": "bag", "sacks": "bag",
    "pack": "pack", "packs": "pack", "packet": "pack", "packets": "pack",
    "पैकेट": "pack", "paquete": "pack", "paquetes": "pack",
    "piece": "piece", "pieces": "piece", "pcs": "piece", "pc": "piece",
    "bottle": "bottle", "bottles": "bottle", "botella": "bottle", "botellas": "bottle",
    "can": "can", "cans": "can", "lata": "can", "latas": "can",
    "jar": "jar", "jars": "jar", "frasco": "jar", "frascos": "jar",
    "bolsa": "bag", "bolsas": "bag",
    "tube": "tube", "tubes": "tube", "tray": "tray", "trays": "tray",
    "dozen": "dozen",
}

COUNT_UNITS = {
    "carton", "box", "bag", "pack", "piece", "bottle", "can", "jar",
    "tube", "tray", "dozen",
}

FILLER_WORDS = {
    "of", "the", "please", "send", "send me", "me", "need", "needs", "want",
    "i", "we", "give", "add", "order", "for", "tomorrow", "morning", "today",
    "mujhe", "chahiye", "de", "do", "dena", "kar", "karo", "ke", "ka", "ki",
    "मुझे", "चाहिए", "दो", "दीजिए", "के", "का", "की", "और",
    "necesito", "por", "favor", "quiero", "dame", "para", "manana",
    "mañana", "y", "el", "la", "los", "las", "un", "una", "de",
}

HEADER_HINTS = (
    "purchase order",
    "buyer",
    "delivery",
    "deliver to",
    "po no",
    "date",
    "gstin",
    "invoice",
    "order no",
    "bill to",
    "ship to",
    "total",
)

_SEPARATOR = re.compile(r"[\n,;]+|\s+and\s+|\s+और\s+|\s+y\s+", re.IGNORECASE)
_NUM = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?)")


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).lower()
    text = text.replace("×", "x")
    text = re.sub(r"(\d+)\s*(?:litres?|liters?|ltrs?|l)\b", r"\1l", text)
    text = re.sub(r"(\d+)\s*(?:kgs?|kilos?|kilograms?)\b", r"\1kg", text)
    text = re.sub(r"(\d+)\s*(?:gms?|grams?|g)\b", r"\1g", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _number_token(token: str) -> tuple[float, int, int] | None:
    """Return (value, start, end) for a numeric or spelled number."""
    m = _NUM.search(token)
    if m:
        return float(m.group(1)), m.start(), m.end()
    for word, value in NUMBER_WORDS.items():
        m = re.search(rf"(?<!\w){re.escape(word)}(?!\w)", token)
        if m:
            return float(value), m.start(), m.end()
    return None


def _unit_after(token: str, end: int) -> tuple[str, int] | None:
    rest = token[end:]
    m = re.match(r"\s*\.?\s*([a-z\u0900-\u097f]+)", rest)
    if not m:
        return None
    word = m.group(1)
    if word in UNIT_ALIASES:
        return UNIT_ALIASES[word], end + m.end()
    return None


def _clean_name(raw: str) -> str:
    raw = re.sub(r"^[\-\*\u2022\.\)\s]+", "", raw)
    raw = re.sub(r"\b(for|tomorrow|morning|today|कल|आज|para|mañana)\b.*$", "", raw)
    raw = re.sub(r"\s+", " ", raw).strip(" -.:;")
    # Drop filler words anywhere: they never carry product identity.
    words = [w for w in raw.split() if w not in FILLER_WORDS]
    return " ".join(words).strip(" -.:;")


def parse_chunk(chunk: str) -> dict | None:
    if re.search(r"\d{1,2}:\d{2}", chunk):  # times, not quantities
        return None
    token = _fold(chunk)
    if not token:
        return None
    for hint in HEADER_HINTS:
        if re.search(rf"\b{re.escape(hint)}\b", token):
            return None
    if re.match(r"^po[\s-]?\d", token):
        return None

    pairs: list[tuple[float, str | None, int, int]] = []
    pos = 0
    while pos < len(token):
        found = _number_token(token[pos:])
        if not found:
            break
        value, start, end = found
        start += pos
        end += pos
        unit_info = _unit_after(token, end)
        if unit_info:
            unit, new_end = unit_info
        else:
            unit, new_end = None, end
        pairs.append((value, unit, start, new_end))
        pos = new_end if new_end > end else end

    if not pairs:
        return None

    chosen = None
    x_match = re.search(r"(?:x|×)\s*(\d+(?:\.\d+)?)", token)
    if x_match:
        qty = float(x_match.group(1))
        chosen = (qty, None, x_match.start(), x_match.end())
    if chosen is None:
        dash = re.search(r"[-–]\s*(\d+(?:\.\d+)?)\s*([a-z\u0900-\u097f]+)?", token)
        if dash:
            unit = UNIT_ALIASES.get((dash.group(2) or "").strip(), dash.group(2))
            chosen = (float(dash.group(1)), unit, dash.start(), dash.end())
    if chosen is None:
        count_pairs = [p for p in pairs if p[1] in COUNT_UNITS]
        chosen = (count_pairs or pairs)[0]

    qty, unit, start, end = chosen
    name = _clean_name(token[:start] + " " + token[end:])
    if not name or name.isdigit() or len(name) < 3:
        return None
    return {
        "requested_name": name,
        "quantity": qty,
        "unit": unit or "",
    }


def heuristic_extract(text: str) -> list[dict]:
    items: list[dict] = []
    for chunk in _SEPARATOR.split(text):
        item = parse_chunk(chunk)
        if item:
            items.append(item)
    if not items:
        item = parse_chunk(text)
        if item:
            items.append(item)
    return items
