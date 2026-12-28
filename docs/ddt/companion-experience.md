# First capability: a context-aware companion

Owner design session, 27–28 December 2026. This is an experience prototype, not a release of a new model or harness. The existing live beta stays unchanged.

## Experience decisions

- DDT is an AI representative with future capabilities. Its first capability is answering questions about Dami using approved portfolio information.
- An opt-out is persistent; otherwise each visit starts with the companion at its normal launcher. It does not chase the pointer on arrival.
- After 45 seconds of foreground attention on one section, it approaches the desktop pointer and stops. The card names the section and offers Yes/No. On touch/mobile use the section with greatest visible overlap, excluding the sticky header.
- A visitor can decline without opening chat. Declining snoozes offers for five minutes; no offer repeats for a section during that visit. Leaving a section retreats without opening chat. The visitor may disable offers permanently or re-enable them through the chat.
- Yes opens a conversation with a named section question and an explanation. The subsequent chat is not constrained to that section. Ordinary chat opens on demand and can answer from any relevant approved section; no generic Explain this section command in the chat.
- Respect reduced motion, keyboard access and the mobile full-screen chat. Avoid moving controls after the offer appears.
- No inference on dwell, pointer movement, decline, or opening chat without a question.

## Prototype and evidence

The preview is gated to `feat/ddt-companion-experience` or explicit local development opt-in; no paid model or API call is made by the prototype. It returns labelled predefined answers using the existing public knowledge snapshot. This validates the experience, not intelligent retrieval or answer quality. A later change must evaluate conversational follow-ups and cross-section grounding with the selected model before any production decision.

Use a fresh production build when releasing; do not promote a preview artifact. The public beta stays on its existing deployment, key and hard cap. Do not merge this prototype or publish the article until Dami reviews the experience.

## Preview QA checklist

- First load: launcher stays docked; no offer before 45 seconds of active attention. Move between sections before the threshold; the timer restarts.
- Desktop: after 45 seconds in What I do, DDT approaches the pointer, shows a named stationary offer and does not request model inference. Move to How I work without accepting; the offer retreats.
- Yes: see the named question and its predefined explanation in chat. Ask about contacting Dami; the answer comes from Contact rather than the originally offered section.
- No: chat remains closed, keyboard focus returns to the launcher, and no new offer appears for five minutes. The declined section is not repeated in the same visit.
- Mobile: touch Yes and No, scroll with an offer focused, check the card stays within the viewport and never covers the manual launcher. Check fullscreen focus and Escape/close behaviour.
- Opt out, reload, and confirm proactive help stays off; manual chat remains available and can re-enable it. Verify both themes and reduced motion.
- Verify a production build renders the existing companion. Do not promote a preview build to production.
