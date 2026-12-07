import { GET_IN_TOUCH } from './copy';

export const linkLine =
  'underline decoration-line/40 decoration-1 underline-offset-[6px] transition-colors hover:text-signal hover:decoration-signal';

/**
 * The closing line of a section: an optional next step, then "Get in touch",
 * which always jumps to #contact.
 */
export function SectionCtas({
  primary,
  lead,
  center = false,
}: {
  primary?: { label: string; href: string };
  lead?: string;
  center?: boolean;
}) {
  return (
    <p
      className={`mt-10 flex flex-wrap items-center ${center ? 'justify-center' : ''} gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-[0.16em]`}>
      {primary && (
        <>
          <a
            href={primary.href}
            className={`inline-flex min-h-11 items-center ${linkLine}`}>
            {primary.label}
            <span aria-hidden='true' className='ml-2'>
              →
            </span>
          </a>
          <span aria-hidden='true' className='text-dim'>
            ·
          </span>
        </>
      )}
      {lead && (
        <span className='normal-case tracking-normal text-dim [font-size:0.9375rem]'>
          {lead}
        </span>
      )}
      <a
        href='#contact'
        className={`inline-flex min-h-11 items-center text-signal ${linkLine}`}>
        {GET_IN_TOUCH}
      </a>
    </p>
  );
}
