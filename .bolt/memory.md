# Project memory

## Product intent & audience

- Voice coach app: an interactive orb starts voice sessions; no gating or sign-in — tapping the orb connects immediately.
- User prioritizes frictionless entry over protection of the OpenAI credit; accepts that anyone who finds the site can start sessions.

## Brand personality & voice

- Assistant explanations in plain, non-technical terms; friendly and reassuring, with follow-up offer.

## Visual design & UX direction

- Orb is the sole entry point: tap → listening, no forms or prompts before session start.
- Avoid gate-style UI (code forms, credentials) anywhere in the flow.

## Decisions, constraints & rationale

- Access code feature fully removed (orb, voice connection code, server-side check, setup guide). Rationale: user explicitly requested removal; not needed as a security feature.
- Server now requires only `OPENAI_API_KEY` (no `TRANQUORA_ACCESS_CODE`).
- Cost protection relies on OpenAI account monthly spend limit plus existing basic rate limit (partial brake only). ~$0.25 per 5-minute chat noted as rough cost reference.
- Server responses during session start are guarded so a bad/error reply cannot crash startup.
- Recurring gotcha: code changes reach the live site only after rebuild/redeploy — a "still broken" report may mean the user tested before redeploy.

## Open questions & assumptions

- Unconfirmed whether the user has actually set a monthly spend limit in their OpenAI account; if abuse/cost concerns arise, that's the suggested mitigation.
- Earlier multi-layer persistence work (storage, cookies, hints) is now moot for the code; no related open items remain.