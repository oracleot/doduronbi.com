import { Instrument_Serif } from 'next/font/google';

/** Display serif for headings. */
export const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
});

/** Tailwind class for the serif. Kept as one literal so Tailwind can see it. */
export const SERIF = '[font-family:var(--font-serif),Georgia,serif]';
