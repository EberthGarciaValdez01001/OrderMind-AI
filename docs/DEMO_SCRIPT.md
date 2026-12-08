# Demo script (3 minutes)

The judges score the product, not the slides. Show it working first.

## Before you start

```bash
cd frontend
npm run dev
```

- Open http://localhost:3000 — it redirects to `/overview`.
- The product app runs on local mock data, so there is no network risk.
- Optional: have the engine running on `:8000` if a judge asks to see real SIE calls
  (`backend/scripts/sie_smoke.py` is the fastest proof).
- Record a backup video of this exact flow.

## Minute 0:00 — the problem, in one sentence

> "A distributor gets 100 orders a day as WhatsApp texts, voice notes and
> handwritten chits. Someone retypes each one. We built the desk that does it
> end to end — and shows why it decided what it decided."

Do not explain the architecture yet.

## Minute 0:20 — Overview

Point at, in this order:

1. **Five KPIs** — total orders, processed, pending approvals, inventory alerts, AI accuracy.
2. **Order volume** — 7 days, processed vs approved.
3. **Orders by format** — text, PDF, image, audio.
4. **Needs attention** — the queues waiting on a human.

Say: "The product is not a chat. It is an operations console with a queue,
inventory and an audit trail."

## Minute 0:50 — AI Processing

1. Go to **AI Processing**.
2. Keep the sample order and hit the send button.
3. Let the four tiles and the six-stage pipeline run:
   Uploading → Transcribing → Extracting → Matching → Checking inventory → Ready.
4. When the result card appears, point at the product, quantity and confidence.

Say: "Any input — text, voice, photo or PDF — goes through the same pipeline.
The order was created with the quantities the customer actually asked for, not
a guess."

If a judge asks about the real models, switch to **AI Agents → System health**
and name them: Qwen3.8 for extraction, Qwen3 Embedding and Reranker for
matching, Whisper for voice, LightOnOCR-3 for handwriting, Qwen3Guard for safety.

## Minute 1:30 — Order detail

1. Go to **Orders**, open a recent order.
2. Left: **Original message** next to **Extracted structure**.
3. **Detected products** — every line has a SKU, confidence bar and a one-line
   explanation of why it matched.
4. **Processing timeline** — each step with its model and time.
5. Right: **Customer credit**, **Transaction total**, **Outbound reply** and the
   guard badge.

Say: "The price is not written by the model. It comes from the catalogue, and
the reply is built from those numbers."

## Minute 2:00 — Approvals

1. Go to **Approvals**.
2. Select an order. Point at the **AI decision**, the **rule** and the flags.
3. Click **Approve order**.
4. The queue count drops, a toast confirms stock and credit were updated.

Say: "The agent can recommend, never confirm. Nothing that commits money moves
without a person. Rejecting has no side effects; approving reserves stock and
updates the credit line."

If there is a **Held** order in the queue, open it: the rule is named and the
button becomes **Approve override**.

## Minute 2:30 — Agents and logs

1. **AI Agents**: four specialists, tasks, accuracy, latency, pause/resume.
2. **Activity Logs**: the audit timeline. Filter by **Rules** or **Guard**.

Say: "Every read, match, rule and message is recorded. If a customer disputes an
order, we replay exactly what happened."

## Minute 2:50 — Close

> "Twenty orders, seven statuses, four agents, thirty SKUs, twelve customers.
> The differentiator is not that it reads WhatsApp — it is that you can see why
> it matched, priced or stopped."

## Questions to expect

**"Is this just a prompt?"**
No. Rules are deterministic; the model extracts and phrases only. The engine in
`backend/` runs the same rules in Python with 7/7 evaluated cases.

**"Is the data real?"**
The product app uses a typed mock layer for a deterministic demo. The engine
calls real SIE models; `scripts/evaluate.py` measures them.

**"How is this different from nBlock or OrderDak?"**
They automate the order. We expose confidence, the rule and the audit — and we
refuse to guess.
