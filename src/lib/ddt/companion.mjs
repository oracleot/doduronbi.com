export const DWELL_MS = 45_000;
export const SNOOZE_MS = 5 * 60_000;
export const SECTIONS = ["top", "practice", "method", "contact", "writing"];

export function companionState(visit = {}) {
  return {
    section: null,
    since: null,
    offer: null,
    offered: Array.isArray(visit.offered) ? visit.offered.filter(id => SECTIONS.includes(id)) : [],
    snoozeUntil: Number.isFinite(visit.snoozeUntil) ? visit.snoozeUntil : 0,
  };
}

export function advanceCompanion(state, { section, now, active }) {
  const candidate = active && SECTIONS.includes(section) ? section : null;
  if (candidate !== state.section) {
    return { ...state, section: candidate, since: candidate ? now : null, offer: null };
  }
  if (!candidate) return state;
  if (state.offer) return state;
  if (now < state.snoozeUntil || state.offered.includes(candidate)) {
    return state.since === null ? state : { ...state, since: null };
  }
  if (state.since === null) return { ...state, since: now };
  if (now - state.since < DWELL_MS) return state;
  return {
    ...state,
    offer: candidate,
    offered: [...state.offered, candidate],
  };
}

export function dismissCompanion(state, now, snooze = true) {
  return {
    ...state,
    section: null,
    since: null,
    offer: null,
    snoozeUntil: snooze ? now + SNOOZE_MS : state.snoozeUntil,
  };
}

export function visitSnapshot(state) {
  return { offered: state.offered, snoozeUntil: state.snoozeUntil };
}

export function mostVisibleSection(rects, height, headerBottom = 0) {
  const visible = rects.filter(r => SECTIONS.includes(r.id))
    .map(r => ({ id: r.id, overlap: Math.max(0, Math.min(height, r.bottom) - Math.max(headerBottom, r.top)) }))
    .filter(r => r.overlap > 0);
  return visible.sort((a, b) => b.overlap - a.overlap)[0]?.id ?? null;
}

export function companionPrototypeEnabled(env) {
  return env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "feat/ddt-companion-experience" ||
    !env.VERCEL_ENV && env.NODE_ENV === "development" && env.DDT_COMPANION_PROTOTYPE === "1";
}

/** Client feature selection only; the API independently validates all beta authority. */
export function companionPublicBetaEnabled(env) {
  return env.VERCEL_ENV === "production" && env.VERCEL_GIT_COMMIT_REF === "main" && env.DDT_BETA_MODE === "public";
}
