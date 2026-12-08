"""Deterministic commercial rules.

The LLM never decides money here. Every branch is a Python function with a
testable outcome, and each outcome carries the rule that fired so the UI can
explain it.
"""

from __future__ import annotations

from ..models import Customer


def _fmt_qty(value: float) -> str:
    return str(int(value)) if float(value).is_integer() else f"{value:g}"


def decide(items: list[dict], customer: Customer) -> dict:
    violations: list[dict] = []
    total = round(sum(i["line_total_inr"] for i in items if i["match_status"] == "matched"), 2)

    unresolved = [i for i in items if i["match_status"] != "matched"]
    for item in unresolved:
        if item["match_status"] == "ambiguous":
            options = ", ".join(c["name"] for c in item["candidates"][:3])
            violations.append(
                {
                    "rule": "ambiguous_match",
                    "product": item["requested_name"],
                    "detail": f"'{item['requested_name']}' could be: {options}",
                    "options": [c["name"] for c in item["candidates"][:3]],
                }
            )
        elif item["match_status"] == "missing_quantity":
            violations.append(
                {
                    "rule": "missing_quantity",
                    "product": item["requested_name"],
                    "detail": f"no quantity given for '{item['requested_name']}'",
                }
            )
        else:
            violations.append(
                {
                    "rule": "unmatched_product",
                    "product": item["requested_name"],
                    "detail": f"'{item['requested_name']}' is not in the catalogue",
                }
            )

    if unresolved:
        return _result(
            "clarification_needed",
            violations,
            total,
            "The order needs one clarification before it can be priced.",
            requires_human=True,
        )

    if not customer.approved:
        violations.append(
            {
                "rule": "customer_blocked",
                "detail": f"{customer.name} is not an approved account",
            }
        )

    for item in items:
        if item["requested_qty"] > customer.max_line_qty:
            violations.append(
                {
                    "rule": "line_limit",
                    "product": item["product_name"],
                    "detail": (
                        f"{item['product_name']}: {_fmt_qty(item['requested_qty'])} "
                        f"{item['unit']} requested, account limit is "
                        f"{customer.max_line_qty} per line"
                    ),
                    "requested": item["requested_qty"],
                    "limit": customer.max_line_qty,
                }
            )

    over_credit = customer.outstanding_inr + total > customer.credit_limit_inr
    if over_credit:
        violations.append(
            {
                "rule": "credit_limit",
                "detail": (
                    f"outstanding ₹{customer.outstanding_inr:,.0f} + this order "
                    f"₹{total:,.0f} exceeds the ₹{customer.credit_limit_inr:,.0f} limit"
                ),
                "outstanding": customer.outstanding_inr,
                "limit": customer.credit_limit_inr,
            }
        )

    if any(v["rule"] in ("customer_blocked", "line_limit", "credit_limit") for v in violations):
        return _result(
            "held",
            violations,
            total,
            "A commercial rule blocks this order until a human decides.",
            requires_human=True,
        )

    partial = [
        i
        for i in items
        if i["stock_status"] in ("insufficient", "out")
    ]
    if partial:
        for item in partial:
            violations.append(
                {
                    "rule": "insufficient_stock",
                    "product": item["product_name"],
                    "detail": (
                        f"{item['product_name']}: {_fmt_qty(item['stock_available'])} "
                        f"{item['unit']} available of {_fmt_qty(item['requested_qty'])} requested"
                    ),
                    "available": item["stock_available"],
                    "requested": item["requested_qty"],
                }
            )
        return _result(
            "partial_pending_approval",
            violations,
            total,
            "Part of the order can ship today; the rest is backordered.",
            requires_human=True,
        )

    return _result(
        "pending_approval",
        violations,
        total,
        "Stock, credit and account rules all pass. Waiting for human approval.",
        requires_human=True,
    )


def _result(
    status: str,
    violations: list[dict],
    total: float,
    reason: str,
    requires_human: bool,
) -> dict:
    return {
        "status": status,
        "violations": violations,
        "primary_rule": violations[0]["rule"] if violations else "all_rules_pass",
        "total_inr": total,
        "reason": reason,
        "requires_human": requires_human,
    }
