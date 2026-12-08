"""The seven demo cases used in the pitch.

Each case mirrors an entry in the problem statement: three input formats,
three languages, one messy match, one ambiguity, one rule-based hold and one
partial fill. `payload_text` is the ground-truth transcript/OCR text so the
demo is reproducible without network access; when a real asset exists the
intake step calls SIE instead.
"""

from __future__ import annotations

DEMO_CASES: list[dict] = [
    {
        "id": "case_01",
        "expected_items": [("MAG-12", 10), ("OIL-1", 5)],
        "title": "Normal text order",
        "subtitle": "English · text · clean request",
        "input_type": "text",
        "language": "en",
        "customer_id": "C001",
        "expected": "pending_approval",
        "payload_text": (
            "Need 10 cartons of Maggi 12 pack and 5 bottles of Fortune "
            "sunflower oil 1 litre for tomorrow morning."
        ),
        "asset": None,
    },
    {
        "id": "case_02",
        "expected_items": [("ATTA-5", 5), ("GHEE-1", 2)],
        "title": "Voice note",
        "subtitle": "Hindi · audio · spoken order",
        "input_type": "audio",
        "language": "hi",
        "customer_id": "C001",
        "expected": "pending_approval",
        "payload_text": "मुझे पांच किलो आटा और दो लीटर अमूल घी चाहिए",
        "asset": "assets/case_02_hi.mp3",
    },
    {
        "id": "case_03",
        "expected_items": [("ATTA-5", 4), ("SUG-1", 6), ("SALT-1", 3)],
        "title": "Handwritten chit",
        "subtitle": "Hindi · photo · messy reference matched",
        "input_type": "image",
        "language": "hi",
        "customer_id": "C002",
        "expected": "pending_approval",
        "payload_text": (
            "आटा 5 किलो x 4\nचीनी 1 किलो x 6\nटाटा नमक x 3"
        ),
        "asset": "assets/case_03_hi.png",
    },
    {
        "id": "case_04",
        "expected_items": [],
        "title": "Ambiguous reference",
        "subtitle": "English · text · agent asks instead of guessing",
        "input_type": "text",
        "language": "en",
        "customer_id": "C001",
        "expected": "clarification_needed",
        "payload_text": "Send me 2 boxes of oil.",
        "asset": None,
    },
    {
        "id": "case_05",
        "expected_items": [("MAG-12", 40), ("SALT-1", 6)],
        "title": "Over-limit purchase order",
        "subtitle": "English · PDF · held by a commercial rule",
        "input_type": "pdf",
        "language": "en",
        "customer_id": "C002",
        "expected": "held",
        "payload_text": (
            "PURCHASE ORDER PO-8841\n"
            "Buyer: Gupta General Store\n"
            "Delivery: 06 Dec, 10:00\n"
            "1. Maggi 12 pack - 40 cartons\n"
            "2. Tata Salt 1 kg - 6 bags\n"
        ),
        "asset": "assets/case_05_en.pdf",
    },
    {
        "id": "case_06",
        "expected_items": [("SUG-1", 12), ("OIL-1", 3)],
        "title": "Spanish order",
        "subtitle": "Spanish · text · third language, same pipeline",
        "input_type": "text",
        "language": "es",
        "customer_id": "C004",
        "expected": "pending_approval",
        "payload_text": (
            "Necesito 12 kilos de azúcar y 3 botellas de aceite de girasol."
        ),
        "asset": None,
    },
    {
        "id": "case_07",
        "expected_items": [("RICE-5", 20)],
        "title": "Partial fill",
        "subtitle": "English · text · only part of the stock exists",
        "input_type": "text",
        "language": "en",
        "customer_id": "C003",
        "expected": "partial_pending_approval",
        "payload_text": "Please send 20 bags of basmati rice.",
        "asset": None,
    },
]

CASES_BY_ID = {c["id"]: c for c in DEMO_CASES}
