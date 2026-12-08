# SIE setup

Everything in OrderMind runs without a key in fixture mode. This guide turns
on the live models.

## 1. Create the account and get the $20

1. Open [console.superlinked.com](https://console.superlinked.com) and sign in.
2. The $20 of Serverless credit is applied to the new account automatically.
3. Go to **API keys** → [console.superlinked.com/console/keys](https://console.superlinked.com/console/keys).
4. Create a key. **Use the US region**: EU keys cannot run inference yet.
5. Copy the secret immediately (`sk-sie-...`). The console shows it only once.

## 2. Put it in the backend

Create `backend/.env` (it is git-ignored):

```dotenv
SIE_API_KEY=sk-sie-...
SIE_BASE_URL=https://api.superlinked.com
DATABASE_URL=sqlite:///./ordermind.db
```

Restart the backend. `GET /api/health` must answer `"mode": "sie"`.

## 3. Prove every capability

```bash
cd backend
python scripts/sie_smoke.py
```

Optional, with real media:

```bash
python scripts/sie_smoke.py --audio samples/note.wav --image samples/chit.png --pdf samples/po.pdf
```

Expected: `[OK]` for encode, score, extract and guard; `[OK]` for speech, ocr
and pdf when you pass the files. A skipped capability prints `[SKIP]`, not a
failure.

## 4. First-call behaviour

- A model with no recent traffic **cold-starts**. The first call can take a
  minute or more; the SDK waits.
- A key created seconds ago can answer `503 KEY_STATE_UNAVAILABLE`. Wait a few
  seconds and retry.
- Rate limits answer `429`. Both `503` and `429` carry `Retry-After`.
- In the app, a failed SIE call degrades instead of crashing the order: the
  extraction step falls back to the deterministic parser and the trace records
  `heuristic-fallback`. That is deliberate, so a cold model cannot kill a demo.

## 5. Cost per demo run

Approximate Serverless list prices (3 Dec 2026):

| Model | Price | Per demo order |
| --- | --- | --- |
| `whisper-large-v3-turbo` | $0.00276 / audio minute | ~$0.0001 |
| `zai-org/GLM-OCR` | $0.25 / 1,000 photos | reference only |
| `lightonai/LightOnOCR-3-4B` | $0.14 in · $1.37 out / 1M tokens | ~$0.001 |
| `docling` | $0.398 / 1,000 pages | ~$0.0004 |
| `Qwen/Qwen3.8-27B-FP8` | $0.25 in · $2.75 out / 1M tokens | ~$0.002 |
| `Qwen/Qwen3-Embedding-4B` | $0.06 / 1M tokens | ~$0.00001 |
| `Qwen/Qwen3-Reranker-4B` | $0.0425 / 1M tokens | negligible |
| `Qwen/Qwen3Guard-Gen-4B` | $0.05 in · $0.75 out / 1M tokens | ~$0.0001 |

A full seven-case demo costs well under one cent. $20 is far more than enough
for development and judging.

## 6. The $500 grant

After the first round, shortlisted teams can request $500 more from the
**Usage** page in the console. You do not need it to start building.

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `ValueError` on client creation | `SIE_API_KEY` is empty and no `SIE_BASE_URL` is set |
| `503 MODEL_LOADING` | first call after idle; the SDK retries, just wait |
| `429` | honour `Retry-After` |
| Hindi transcription fails | confirm the model is `openai/whisper-large-v3-turbo`; Parakeet v3 is European-only |
| Vision works in the SDK but not over MCP | known limitation in SIE's MCP surface; OrderMind calls the SDK/HTTP API directly |

Model IDs are centralised in `backend/app/sie/models.py` so swapping a model is
a one-line change.
