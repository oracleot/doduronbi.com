/**
 * Reveal an already validated response locally. No provider token is rendered
 * until the full response has passed the server and client validation barriers.
 * @param {string} text
 * @param {(visible: string) => void} show
 * @param {{active?: () => boolean, skip?: () => boolean, wait?: (ms: number) => Promise<void>}} options
 */
export async function revealValidatedAnswer(text, show, {
  active = () => true,
  skip = () => false,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)),
} = {}) {
  const characters = Array.from(text);
  const stride = Math.max(6, Math.ceil(characters.length / 60));
  if (!active()) return false;
  if (skip() || characters.length <= stride) return true;
  // First slice is shown synchronously; there is no additional initial delay.
  for (let end = stride; end < characters.length; end += stride) {
    if (!active()) return false;
    if (skip()) return true;
    show(characters.slice(0, end).join(""));
    await wait(35);
  }
  return active();
}
