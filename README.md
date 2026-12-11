# PaySentinel AI — Phase 2

Phase 2 adds read-only evidence tools, deterministic/live/fallback investigation orchestration, server-only Gemini calls, validated APIs, simulated approval, and report generation.

## Gemini configuration

Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` in server-side Vercel environment variables. They are never prefixed with `NEXT_PUBLIC_` and are never sent to the browser.

## Abuse protection limitation

Routes enforce bounded JSON bodies, fixed scenario/mode allowlists, short investigation timeouts, bounded Gemini output, and a best-effort per-process IP limiter. Vercel instances are distributed, so this limiter is not a global control. Production deployment must also configure Vercel Firewall/WAF or an equivalent distributed rate-limit provider; no persistent rate-limit database is introduced in this phase.
