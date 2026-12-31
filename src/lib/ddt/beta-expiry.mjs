// Browser timer delays are limited to a signed 32-bit integer.
export const MAX_TIMER_DELAY_MS = 2_147_483_647;

/** Schedule an absolute deadline, rechecking it after every bounded wake.
 * @param {number} deadlineMs
 * @param {() => void} onExpire
 */
export function scheduleBetaExpiry(deadlineMs, onExpire) {
  let timer = null;
  let cancelled = false;

  const check = () => {
    timer = null;
    if (cancelled) return;
    const remaining = deadlineMs - Date.now();
    if (remaining <= 0) {
      onExpire();
      return;
    }
    timer = setTimeout(check, Math.min(remaining, MAX_TIMER_DELAY_MS));
  };

  check();
  return () => {
    cancelled = true;
    if (timer !== null) clearTimeout(timer);
  };
}
