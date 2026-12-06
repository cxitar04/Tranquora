# Project memory

## Product intent & audience

- App includes a voice coach feature accessed via an orb UI component that gates sessions behind an access code (server-side validated).
- Audience expectation: low-friction entry — returning users should not re-enter the access code.

## Brand personality & voice

- Assistant explains fixes in plain, non-technical terms ("why it kept asking", "what I changed"), friendly and reassuring with a follow-up offer.

## Visual design & UX direction

- Voice coach entry point is an interactive orb component that prompts for an access code when needed.
- Preferred pattern: persist credentials/gating values so the prompt appears at most once per device; prompt again only if the code is rejected by the server (then clear stored value).

## Decisions, constraints & rationale

- Access code persistence uses three layers: in-memory (per visit), localStorage, and a mirrored cookie. Rationale: embedded/preview browsers and privacy settings can block or wipe localStorage; any surviving layer lets the orb skip the prompt.
- Server responses during session start are guarded so a bad/error reply cannot crash session startup.
- Rejected codes still clear stored values and re-prompt once (intentional behavior retained).

## Open questions & assumptions

- Unverified whether the fix covers all environments where storage is blocked entirely (memory + cookie should, but cookie availability in some embedded browsers is unconfirmed).
- If prompt reappears, need user's device/browser to diagnose the remaining case.