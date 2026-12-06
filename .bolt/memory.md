# Project memory

## Product intent & audience

- App includes a voice coach feature accessed via an orb UI component that gates sessions behind an access code (server-side validated).
- Audience expectation: low-friction entry — returning users should not re-enter the access code.

## Brand personality & voice

- Assistant explains fixes in plain, non-technical terms ("why it kept asking", "what I changed"), friendly and reassuring with a follow-up offer.

## Visual design & UX direction

- Voice coach entry point is an interactive orb component that prompts for an access code when needed.
- Preferred pattern: persist credentials/gating values so the prompt appears at most once per device; prompt again only if the code is rejected by the server (then clear stored value).
- When persistence is fully blocked (preview panes, Incognito), the form shows a plain-language hint explaining it can't remember the code and suggests opening in a normal browser tab, instead of failing silently.

## Decisions, constraints & rationale

- Access code persistence now uses four layers: in-memory (per visit), sessionStorage, localStorage, and a mirrored cookie. Rationale: embedded/preview browsers and privacy settings can block or wipe some storage types; any surviving layer lets the orb skip the prompt.
- Server responses during session start are guarded so a bad/error reply cannot crash session startup.
- Rejected codes still clear stored values and re-prompt once (intentional behavior retained).
- Recurring gotcha: code changes only reach the live site after rebuild/redeploy — a "still broken" report may just mean the user tested before redeploy.

## Open questions & assumptions

- Unconfirmed whether all embedded browsers honor cookies; if the prompt reappears in a normal Chrome tab after redeploy, next diagnostic step is asking whether the user is in a regular tab or preview window.
- Assume preview panes/Incognito will always prompt (accepted limitation, mitigated by the in-form hint).