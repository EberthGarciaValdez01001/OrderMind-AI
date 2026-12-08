# OrderMind AI

**Workflow:** A distributor's order desk. Every day a person retypes WhatsApp texts, listens to voice notes and decodes handwritten chits into the ERP before a truck can leave.

**Input:** Text, voice notes, photos of handwritten order chits and PDF purchase orders — in Spanish and English.

**Action:** The agent extracts typed line items, matches them to the catalogue with visible confidence, checks stock, credit and account rules, then produces an approval-ready order and a reply in the customer's language.

**Proof:** Twenty orders across every status, a full audit trail, per-item confidence, the exact rule that fired, and a guard check on every outbound message. Nothing that commits money is confirmed without a human.

> Superlinked has permission to republish this project as an example.

---

## What you see

`frontend/` is the product surface: a full SaaS workspace, not a landing page.

| Module | What it does |
| --- | --- |
| **Overview** | Greeting, five KPI cards, 7-day volume chart, format mix, recent orders, agent activity, queues needing a human |
| **Orders** | Search, status and format filters, full order table |
| **Order detail** | Original message, extracted structure, per-line confidence and explanation, decision, customer credit, outbound reply, processing timeline |
| **AI Processing** | Chat intake and drag & drop for audio/photo/PDF, animated six-stage pipeline, result card that creates a real order |
| **Inventory** | 30-SKU table, stock health, low-stock alerts, add-product modal, stock adjustment drawer |
| **Customers** | 12 accounts, credit utilisation, status, recent orders |
| **Approvals** | Human-in-the-loop queue with approve, reject and request-clarification; approving reserves stock and updates credit |
| **AI Agents** | Four specialists with status, tasks, accuracy, latency, sparklines, pause/resume |
| **Activity Logs** | 75-event audit timeline, filters, actor breakdown, export |
| **Settings** | Workspace, AI thresholds, approval policy, channels, languages, integrations |

Design system: light canvas, navy sidebar, electric blue `#3B82F6` and violet `#8B5CF6`, Inter, Lucide icons, Recharts, soft borders and shadows. Built with **Next.js 15, TypeScript, Tailwind CSS v4** and shadcn-style primitives written in `components/ui.tsx` (no CLI dependency).

Everything is interactive: filters, search, modals, toasts, stock edits, approvals and a simulated intake that produces an order you can review.

## Two layers, one contract

The repository ships two things that share the same data model:

```
frontend/   product app · GTQ demo data · 30 SKUs · 12 customers · 20 orders
            ↓ lib/store.tsx + lib/types.ts  (the seam)
backend/    agent engine · FastAPI · real SIE calls · 7 evaluated cases
```

- The **frontend** runs on a typed mock layer (`lib/mock-data.ts`) so the demo is instant and deterministic. Currency is GTQ.
- The **backend** is the working pipeline used to prove the AI end to end against SIE Serverless. Its scripted evaluation uses the hackathon's India scenario (INR) because that is the track brief.
- `lib/store.tsx` is the only place that mutates state. Swapping it for `fetch` calls to FastAPI is a contained change; `lib/types.ts` already mirrors the API contract (`order`, `items`, `decision`, `timeline`).

## The agent pipeline

```
message ─▶ INGEST ─▶ EXTRACT ─▶ MATCH ─▶ DECIDE ─▶ COMPOSE ─▶ GUARD ─▶ human approval
            SIE        SIE/LLM     SIE        rules       templates   SIE
          audio/OCR              encode+rerank  stock/credit/limits
```

1. **Ingest** — Whisper transcribes voice, LightOnOCR-3 reads handwritten photos, Docling parses PDFs.
2. **Extract** — the LLM returns typed lines (`requested_name`, `quantity`, `unit`), never a paragraph.
3. **Match** — lexical prefilter + SIE embeddings + reranker, with candidates and confidence kept for the audit.
4. **Decide** — deterministic Python rules for stock, credit, account status and per-line limits. The LLM never computes money.
5. **Compose** — facts and prices are inserted as literals into Spanish/English templates.
6. **Guard** — every outbound message passes Qwen3Guard before it leaves.
7. **Approve** — anything that commits money stops for a human; approval, rejection and registration are logged.

## SIE integration

Model IDs verified against [superlinked.com/models](https://superlinked.com/models) on 3 Dec 2026, all on SIE Serverless.

| Job | SIE primitive | Model |
| --- | --- | --- |
| Speech → text | Extract (audio) | `openai/whisper-large-v3-turbo` |
| Handwritten photo → markdown | Extract (OCR) | `lightonai/LightOnOCR-3-4B` |
| PDF → markdown | Extract (document) | `docling` |
| Free text → typed line items | Generate | `Qwen/Qwen3.8-27B-FP8` |
| Product retrieval | Encode | `Qwen/Qwen3-Embedding-4B` |
| Candidate ranking | Score | `Qwen/Qwen3-Reranker-4B` |
| Outbound message guard | Generate | `Qwen/Qwen3Guard-Gen-4B` |

`Parakeet TDT 0.6B v3` is faster but only covers European languages, so it cannot transcribe Hindi — that is why Whisper is the default. `GLM-OCR` is cheaper but confused ट with त on Devanagari handwriting in our tests; LightOnOCR-3 read the same chit cleanly.

## Quickstart

**Product app**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 — it redirects to `/overview`. No backend required.

**Agent engine** (optional, needs an SIE key)

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r backend/requirements.txt

cp .env.example backend/.env       # add SIE_API_KEY
cd backend
uvicorn app.main:app --reload --port 8000
```

```bash
cd backend
python scripts/run_demo.py --reset --assert     # 7 scripted cases
python scripts/evaluate.py --reset              # measured line/qty accuracy
python scripts/sie_smoke.py                     # verifies every SIE capability
```

## Demo data

- **30 products** across Abarrotes, Bebidas, Limpieza, Lácteos, Snacks and Condimentos, priced in GTQ, with suppliers and minimum stock.
- **12 customers** with contacts, credit limits, outstanding balances and statuses (`active`, `review`, `blocked`).
- **20 orders** across seven statuses: pending, approved, registered, held, clarification, partial and rejected.
- **75 audit events** plus system events, four agents and 7-day chart series.

Currency is GTQ. Amounts use `Intl.NumberFormat("es-GT")`.

## Commercial rules

| Rule | Behaviour |
| --- | --- |
| Ambiguous match | asks which product, lists the candidates |
| Product not found | says so, never auto-selects |
| Missing quantity | asks for the quantity |
| Insufficient stock | proposes a partial fill with the backorder listed |
| Account not approved | holds the order |
| Quantity above per-line limit | holds the order |
| Credit exceeded | holds the order |
| All rules pass | waits for human approval |

Thresholds live in the Settings screen and in `.env` for the engine: below `0.55` the agent does not select; two candidates within `0.06` are ambiguous; above `0.82` a match is auto-accepted but still needs human approval to commit money.

## Measured results

From `python scripts/evaluate.py` on the engine's seven-case set, **SIE live mode** (warm models, 3 Dec 2026):

| Metric | Result |
| --- | --- |
| End-to-end outcomes | 7/7 |
| Line items identified | 12/12 |
| Exact quantity match | 12/12 |
| Average processing time | 4.4 s per order |

Fixture mode runs the same suite in ~40 ms. Treat this as a regression check on twelve scripted lines, not a benchmark.

## What already exists

| Product | What it does | What OrderMind adds |
| --- | --- | --- |
| [nBlock](https://nblock.ai/en/product/order-taking/) | order taking from WhatsApp, voice and photos | per-product confidence, explicit questions, rule-level audit |
| [ZöTok AI](https://marketplace.microsoft.com/en-us/product/zotok.zotok) | B2B WhatsApp orders with voice, images, invoices, payments | deterministic pricing, human approval gate, bilingual replies |
| [OrderDak](https://www.orderdak.com/) | PO from WhatsApp/email/PDF/photo into Tally | semantic matching with visible scores, explainable holds |

OrderMind does not claim to invent order automation. It focuses on the part these products hide: **showing why the agent matched, priced or stopped an order**, and refusing to guess when it is not sure.

## Safety

- The LLM never computes prices, discounts or totals; the deterministic layer does.
- Every order that commits money needs a human approval.
- Qwen3Guard checks every outbound message; a blocked message is replaced with a safe fallback and escalated.
- Rejecting never touches stock or credit. Approving reserves stock and adds to outstanding. Registering finalises it.
- Every step is written to the audit log with the raw output that produced it.

## Repository layout

```
frontend/
  app/
    overview/          dashboard
    orders/            list + /orders/[id] detail
    intake/            AI processing
    inventory/         catalogue and stock
    customers/         accounts and credit
    approvals/         human-in-the-loop queue
    agents/            four-agent console
    logs/              audit timeline
    settings/          workspace and thresholds
  components/          shell, ui primitives, charts, tables
  lib/                 types, mock data, store, formatting
backend/
  app/                 FastAPI, SIE gateway, agents, rules
  scripts/             demo, evaluation, smoke test, asset generator
  assets/              synthetic voice note, chit, PDF
docs/
  SIE_SETUP.md
  DEMO_SCRIPT.md
```

## Limitations

- The product app uses a local mock store. It is designed to be replaced by the FastAPI endpoints, but that wiring is not included.
- The WhatsApp side is simulated; there is no live Business API.
- The demo database for the engine is SQLite. Swap `DATABASE_URL` for PostgreSQL for multi-user use.
- The evaluation set is small. Extend `demo_cases.py` before quoting accuracy.

## License

MIT — see [`LICENSE`](LICENSE).
