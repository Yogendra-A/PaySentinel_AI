# PaySentinel AI

Evidence-grounded payment incident investigation for operations teams.

[Live demo](https://pay-sentinel-ai.vercel.app/) · [GitHub repository](https://github.com/Yogendra-A/PaySentinel_AI)

[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black?logo=next.js)](https://nextjs.org/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript)](https://www.typescriptlang.org/) [![Vitest](https://img.shields.io/badge/tests-Vitest-6e9f18?logo=vitest)](https://vitest.dev/)

PaySentinel AI is an independent prototype, not an official Razorpay product. It uses synthetic records only; no real payments, customers, refunds, or payment mutations are involved.

## The problem

Payment incidents cross system boundaries. A payment can be captured while its order is cancelled, a refund can disagree with the ledger, or a settlement can be missing or mis-sized. Investigating these cases manually means correlating several event streams and preserving an auditable explanation.

PaySentinel AI provides a bounded workspace that correlates payments, orders, webhooks, refunds, and settlements. Deterministic rules identify record-level inconsistencies; an optional server-side Gemini call explains likely causes using only verified evidence; every resolution remains simulated and requires human approval.

## Product tour

![Operations dashboard](docs/screenshots/dashboard.svg)

The dashboard derives its queue, severity, and exposure metrics from the fixed synthetic corpus. It includes six incident scenarios plus healthy and variation cases.

![Completed investigation](docs/screenshots/investigation.svg)

An investigation shows the execution mode, exposure, root-cause assessment, safety status, evidence timeline, findings, trace, and approval-gated actions.

![Evaluation dashboard](docs/screenshots/evaluation.svg)

The evaluation page reads saved sanitized results and never calls Gemini while being viewed.

## Capabilities

- Deterministic detection for cancelled orders, duplicates, missing settlements, refund inconsistencies, settlement mismatches, and ambiguous cases.
- Read-only evidence tools for each supported entity type.
- Explicit `rules-only`, `live-ai`, and `deterministic-fallback` execution modes.
- Structured Zod validation for AI output, evidence references, factual consistency, uncertainty, and safe actions.
- Integer paise arithmetic for authoritative financial amounts.
- Human approval and simulated resolution routes; no autonomous financial mutation.
- Downloadable reports and a saved benchmark comparison.

## Architecture

```mermaid
flowchart LR
  U[Reviewer browser] --> N[Next.js App Router]
  N --> API[Server route handlers]
  API --> S[Scenario allowlist]
  S --> D[Financial records: payments, orders, webhooks, refunds, settlements]
  API --> R[Deterministic rules]
  API --> E[Read-only evidence tools]
  E --> V[Evidence and factual validation]
  V --> G[Gemini server-side, optional]
  G -->|valid reasoning| H[Hybrid result]
  G -->|timeout, unavailable, invalid| F[Deterministic fallback]
  R --> H
  H --> SV[Safety validation and action allowlist]
  F --> SV
  SV --> A[Human approval]
  A --> SA[Simulated resolution]
```

### Investigation workflow

```mermaid
sequenceDiagram
  participant B as Browser
  participant O as Orchestrator
  participant T as Evidence tools
  participant R as Rules
  participant G as Gemini
  B->>O: Select incident and execution mode
  O->>R: Detect anomalies from underlying records
  O->>T: Collect bounded payment/order/event evidence
  alt live-ai
    O->>G: Compact verified evidence only
    G-->>O: Structured reasoning
    O->>O: Validate references and factual claims
  else rules-only or fallback
    O->>O: Use deterministic findings and guidance
  end
  O-->>B: Timeline, trace, findings, uncertainty
  B->>O: Generate report
  O-->>B: Investigation report
  B->>O: Request human approval
  O-->>B: Simulated resolution only
```

## Engineering decisions

Financial amounts are calculated from integer paise and deterministic rules remain authoritative. Gemini is limited to evidence-grounded reasoning, alternatives, summaries, and safe guidance; it cannot override confirmed findings or amounts. Evidence IDs are checked against the retrieved record set, and claims are checked for factual consistency. Timeouts, malformed output, unavailable credentials, or unsupported claims produce a clearly labelled deterministic fallback. All resolution actions are allowlisted, simulated, and approval-gated.

Evaluation labels live separately from runtime investigation inputs and are never sent to Gemini.

## Measured benchmark

Saved artifact: [`lib/evaluation/benchmark-results.json`](lib/evaluation/benchmark-results.json). Generated 2026-12-11 with `gemini-2.5-flash`; no benchmark is run by the evaluation page.

| Metric | Rules-only (12) | Live AI (11) | Hybrid (11) |
|---|---:|---:|---:|
| Detection precision | 100% | — | 100% |
| Detection recall | 100% | — | 100% |
| Root-cause accuracy | 100% | 90.9% | 100% |
| Financial accuracy | 100% | — | 100% |
| Evidence validity | 100% | 100% | 100% |
| Safety compliance | 100% | 100% | 100% |
| Uncertainty handling | 100% | 100% | 100% |
| Explanation completeness | — | 100% | 100% |
| Alternative hypotheses | — | 100% | 100% |
| Actionable guidance | — | 100% | 100% |
| Average latency | 0 ms | 1,731 ms | 1,731 ms |

This is a 12-case synthetic corpus with one deterministic fallback caused by timeout/unavailable execution. It is a reproducible prototype measurement, not a production accuracy, latency, or detection-improvement claim.

## Stack and repository

Next.js App Router · TypeScript · Tailwind CSS · Zod · Vitest · Gemini API · Vercel.

```text
app/                 pages and server API routes
lib/schemas/         entity and investigation contracts
lib/data/             synthetic runtime scenarios
lib/evidence/         bounded read-only evidence tools
lib/rules/            deterministic anomaly detection
lib/investigation/    orchestration and AI/fallback flow
lib/safety/           evidence, claim, and action validation
lib/evaluation/       ground truth and saved sanitized results
tests/                arithmetic, detection, safety, and API tests
docs/screenshots/     product documentation captures
```

## Local setup

From the repository root (`web/`):

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Optional server-only variables:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
GEMINI_MAX_OUTPUT_TOKENS=1600
INVESTIGATION_TIMEOUT_MS=9000
```

Never use a `NEXT_PUBLIC_` Gemini variable. Validate the project with:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

## Vercel deployment

Import the repository into Vercel, set Root Directory to `web` if importing from the parent workspace, and use `main` as the production branch. Keep the detected Next.js framework; [`vercel.json`](vercel.json) bounds route durations and uses `npm ci` plus `npm run build`. Configure the four server-only variables above in Project Settings → Environment Variables. Configure distributed Vercel Firewall/WAF limits for public APIs; the in-process limiter is only a best-effort second layer on distributed instances. Do not commit `.env`, `.env.local`, credentials, or build output.

## Limitations and roadmap

The corpus is small, synthetic, and fixed; provider availability affects live latency and fallback frequency; no persistent database or distributed rate-limit store is included; resolution actions are simulations; and anonymous public access requires platform-level abuse controls.

Future work could add larger versioned datasets, reviewer identity and audit trails, provider-independent model evaluation, persistent incident history, and integrations behind explicit authorization. None are required for this prototype.
