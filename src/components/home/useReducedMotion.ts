'use client';

import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * The reader's reduced-motion preference. Starts false on the server and on
 * the first client render, so hydration matches, then follows the media
 * query. (framer-motion's hook reads the query during the first client
 * render, which makes the server and client markup differ.)
 */
export function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduce;
}
