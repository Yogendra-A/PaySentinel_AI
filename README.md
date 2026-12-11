# PaySentinel AI

PaySentinel AI is an independent prototype for evidence-grounded payment incident investigation. It correlates synthetic payments, orders, webhooks, refunds, and settlements to surface inconsistencies, explain likely causes, and recommend safe, human-approved next steps.

It is not an official Razorpay product. No real transactions, customer information, refunds, or payment mutations are used.

## Solution

- Deterministic rules derive anomalies from underlying records.
- Read-only evidence tools provide bounded access to each payment entity.
- Gemini receives compact synthetic evidence only and returns structured findings.
- Zod validates output, evidence references, factual claims, uncertainty, and safe-action constraints.
- Rules-only, live-ai, and deterministic-fallback execution modes are explicit.
- Approval and report routes are simulated and require human approval.

## Architecture

Next.js App Router and server route handlers run as one Vercel application. Synthetic records live in `lib/data`; evaluation labels remain in `lib/evaluation/groundTruth.ts` and are never included in Gemini prompts. `lib/investigation/orchestrator.ts` coordinates evidence, rules, Gemini, safety validation, and fallback behavior.

## Measured Phase 4B benchmark

The saved sanitized run in `lib/evaluation/benchmark-results.json` used 12 identical cases on 2026-12-11 with `gemini-2.5-flash`.

| Metric | Rules-only | Live-only AI | Hybrid end-to-end |
|---|---:|---:|---:|
| Detection precision | 100% | N/A | 100% |
| Detection recall | 100% | N/A | 100% |
| Root-cause accuracy | 100% | 90.9% | 100% |
| Financial accuracy | 100% | N/A | 100% |
| Evidence validity | 100% | 100% | 100% |
| Safety compliance | 100% | 100% | 100% |
| Uncertainty handling | 100% | 100% | 100% |
| Explanation completeness | N/A | 100% | 100% |
| Alternative hypotheses | N/A | 100% | 100% |
| Actionable guidance | N/A | 100% | 100% |
| Average latency | 0 ms | 1,731 ms | 1,731 ms |

Eleven cases completed live AI execution and one used deterministic fallback because of a timeout/unavailable response. Live-only measures Gemini reasoning; hybrid end-to-end preserves deterministic findings and paise amounts, then adds validated Gemini reasoning. Results contain no model text or ground-truth labels.

## Setup

```powershell
npm install
npm run dev
```

Optional server-only environment variables:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
GEMINI_MAX_OUTPUT_TOKENS=1600
INVESTIGATION_TIMEOUT_MS=9000
```

Run validation with `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

The evaluation page reads the saved benchmark through `GET /api/evaluation` and does not call Gemini. A local-only `POST /api/evaluation/run` performs a fresh benchmark; it is disabled in production.

## Vercel deployment readiness

No deployment was performed in this phase. Configure the project as follows:

1. Import `Yogendra-A/PaySentinel_AI` into Vercel.
2. Set Root Directory to `web` and Production Branch to `main`.
3. Keep the detected Next.js framework. `vercel.json` sets `npm ci`, `npm run build`, and bounded route durations.
4. Add these Production environment variables in Vercel Project Settings → Environment Variables: `GEMINI_API_KEY` (secret value), `GEMINI_MODEL=gemini-2.5-flash`, `GEMINI_MAX_OUTPUT_TOKENS=1600`, and `INVESTIGATION_TIMEOUT_MS=9000`. Do not create any `NEXT_PUBLIC_GEMINI_*` variable.
5. In Vercel Firewall/WAF, add distributed IP-based rate limits before making the project public: `/api/investigate` at 20 requests per 5 minutes per IP, and `/api/report`, `/api/approve-resolution`, and `/api/evaluation` at 60 requests per 5 minutes per IP. Enable bot protection if available. These controls are required because the in-process limiter is only a best-effort second layer on distributed Vercel instances.
6. After deployment, anonymously verify the dashboard, all 12 scenario selections, one rules-only investigation, one live/fallback investigation, evidence display, simulated approval, report download, `/evaluation`, and 429 behavior under the firewall rule.

The 12-case benchmark is a small fixed synthetic evaluation corpus, not a production accuracy or latency claim. Live AI results are sampled measurements and can vary with provider availability, model changes, quota, and network conditions.

## Security and production limitations

Credentials are server-only, `.env` and `.env.local` are ignored, requests use fixed scenario/mode allowlists, bodies are bounded, Gemini output is capped, and investigations have timeouts. Distributed Vercel Firewall/WAF rate limits are a deployment prerequisite; the in-process limiter is only a second layer. No database or persistent rate-limit store is included.

Security audit for Phase 4 found no exposed credentials in tracked files or Git history. The only generic secret-pattern match was the harmless `queue-microtask` package version in `package-lock.json`.
