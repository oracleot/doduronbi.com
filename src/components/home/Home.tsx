import Link from 'next/link';
import { contact, hero, identity, now, whatIDo } from './copy';
import { SERIF, serif } from './fonts';
import { Clients } from './Clients';
import { HowIWork } from './HowIWork';
import { Palette } from './Palette';
import { ThemeToggle, themeScript } from './ThemeToggle';
import './theme.css';
import { SectionCtas, linkLine } from './SectionCtas';

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;
const label = 'font-mono text-xs uppercase tracking-[0.18em] text-dim';
const row =
  'mx-auto grid max-w-6xl gap-6 px-4 py-20 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:py-32';

/**
 * The home page. A quiet, typographic page: dark ink by default, with a light
 * theme and five accent presets. This wrapper is the theme root: the inline
 * script and the theme and palette controls set `data-theme` and
 * `data-accent` on it.
 */
export function Home() {
  return (
    <div
      suppressHydrationWarning
      className={`home ${serif.variable} min-h-screen overflow-x-clip bg-ink text-foreground`}>
      {/* Applies a stored theme before first paint. */}
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      <a
        href='#main'
        className='sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-signal focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:text-ink'>
        Skip to content
      </a>

      <header className='mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8'>
        <Link
          href='/'
          className={`${SERIF} whitespace-nowrap text-lg leading-none sm:text-xl`}>
          {hero.title}
        </Link>
        <nav aria-label='Primary'>
          <ul className='flex items-center gap-0 font-mono text-xs uppercase tracking-[0.12em] sm:gap-1 sm:tracking-[0.16em]'>
            <li>
              <a
                href='#how'
                className='hidden px-3 py-3 hover:text-signal sm:inline-block'>
                {whatIDo.cta}
              </a>
            </li>
            <li>
              <a
                href='#contact'
                className='inline-block whitespace-nowrap px-2 py-3 hover:text-signal sm:px-3'>
                Get in touch
              </a>
            </li>
            <li className='sm:ml-1'>
              <ThemeToggle />
            </li>
            <li>
              <Palette />
            </li>
          </ul>
        </nav>
      </header>

      <main id='main'>
        {/* 1 · hero, with the client band in the same first screen */}
        <section
          aria-labelledby='hero-title'
          className='mx-auto flex min-h-[calc(100svh-4.25rem)] max-w-6xl flex-col px-4 sm:px-8'>
          <div className='flex flex-1 flex-col justify-center pb-7 pt-2 lg:pb-8'>
            <p className='flex items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-dim'>
              <span aria-hidden='true' className='h-px w-8 bg-signal' />
              {hero.hello}
            </p>
            <h1
              id='hero-title'
              className={`${SERIF} mt-4 text-[clamp(2.9rem,7.4vw,6.1rem)] leading-[0.96] tracking-[-0.01em]`}>
              {hero.headline}
            </h1>
            <p
              className={`${SERIF} mt-2 max-w-4xl text-[clamp(1.9rem,4.6vw,3.75rem)] italic leading-[1.02] text-foreground/85`}>
              {hero.tail}
            </p>
            <p className='mt-5 max-w-xl text-lg leading-relaxed text-foreground sm:text-xl'>
              {hero.promise}
            </p>
            <div className='mt-7 flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-xs uppercase tracking-[0.16em]'>
              <a
                href='#now'
                className='inline-flex min-h-11 items-center bg-signal px-5 font-semibold text-ink transition-opacity hover:opacity-90'>
                {hero.ctaWork}{' '}
                <span aria-hidden='true' className='ml-2'>
                  ↓
                </span>
              </a>
              <a
                href='#contact'
                className={`inline-flex min-h-11 items-center ${linkLine}`}>
                Get in touch
              </a>
            </div>
          </div>
          <Clients />
        </section>

        {/* 3 · what I do */}
        <section
          id='what-i-do'
          aria-labelledby='do-title'
          className='scroll-mt-4 border-t border-line/15'>
          <div className={row}>
            <h2 id='do-title' className={`${label} lg:col-span-3 lg:pt-3`}>
              {whatIDo.title}
            </h2>
            <div className='lg:col-span-9'>
              <ul className='border-t border-line/15'>
                {whatIDo.items.map((item) => (
                  <li
                    key={item.kind}
                    className='grid gap-3 border-b border-line/15 py-8 md:grid-cols-2 md:gap-10 lg:py-10'>
                    <h3
                      className={`${SERIF} text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.05]`}>
                      <span className='mb-2 block font-mono text-xs uppercase tracking-[0.18em] text-signal'>
                        {item.kind}
                      </span>
                      {item.title}
                    </h3>
                    <div className='md:pt-0.5'>
                      <p className='font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-dim'>
                        {whatIDo.source}
                      </p>
                      <p className='mt-2 leading-relaxed text-foreground/90'>
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <SectionCtas primary={{ label: whatIDo.cta, href: '#how' }} />
            </div>
          </div>
        </section>

        {/* 4 · working on now */}
        <section
          id='now'
          aria-labelledby='now-title'
          className='scroll-mt-4 border-t border-line/15'>
          <div className={row}>
            <h2 id='now-title' className={`${label} lg:col-span-3 lg:pt-3`}>
              {now.title}
            </h2>
            <div className='lg:col-span-9'>
              <ol className='space-y-20 lg:space-y-28'>
                {now.items.map((item, i) => (
                  <li key={item.meta}>
                    <p className='flex items-baseline gap-4 font-mono text-xs uppercase tracking-[0.16em]'>
                      <span className='tabular-nums text-signal'>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className='text-dim'>{item.meta}</span>
                    </p>
                    <h3
                      className={`${SERIF} mt-4 text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.02]`}>
                      {item.title}
                    </h3>
                    <div className='mt-6 max-w-2xl space-y-4 text-lg leading-relaxed text-foreground/90'>
                      {item.text.map((t) => (
                        <p key={t}>{t}</p>
                      ))}
                    </div>
                    <ul className='mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-xs uppercase tracking-[0.16em]'>
                      {item.links.map((l) => (
                        <li key={l.label}>
                          {l.href ? (
                            <a
                              href={l.href}
                              {...(l.external ? external : {})}
                              className={`inline-flex min-h-11 items-center ${linkLine}`}>
                              <span
                                aria-hidden='true'
                                className='mr-2 text-signal'>
                                →
                              </span>
                              {l.label}
                              {l.external && (
                                <span className='sr-only'>
                                  {' '}
                                  (opens in a new tab)
                                </span>
                              )}
                            </a>
                          ) : (
                            <span className='inline-flex min-h-11 items-center text-dim'>
                              {l.label}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
              <div className='mt-16 border-t border-line/15 pt-2'>
                <SectionCtas lead={now.ctaLead} />
              </div>
            </div>
          </div>
        </section>

        {/* 5 · how I work (scroll-driven) */}
        <HowIWork />

        {/* 6 · contact */}
        <section
          id='contact'
          aria-labelledby='contact-title'
          className='scroll-mt-4 border-t border-line/15'>
          <div className={row}>
            <p className={`${label} lg:col-span-3 lg:pt-5`}>
              <span
                aria-hidden='true'
                className='mr-3 inline-block h-px w-8 bg-signal align-middle'
              />
              {identity.name}
            </p>
            <div className='min-w-0 lg:col-span-9'>
              <h2
                id='contact-title'
                className={`${SERIF} text-[clamp(2.6rem,6.8vw,5.5rem)] leading-[0.98]`}>
                {contact.title}
              </h2>
              <p className='mt-8 max-w-2xl text-lg leading-relaxed sm:text-xl'>
                {contact.text}
              </p>
              <ul className='mt-12 flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.16em]'>
                <li>
                  <a
                    href={`mailto:${identity.email}`}
                    className='inline-flex min-h-11 items-center bg-signal px-5 font-semibold text-ink transition-opacity hover:opacity-90'>
                    {contact.email}
                  </a>
                </li>
                {[
                  contact.linkedin,
                  contact.github,
                  { label: contact.resume, href: identity.resume },
                ].map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...external}
                      className='inline-flex min-h-11 items-center gap-2 border border-line/30 px-4 transition-colors hover:border-signal hover:text-signal'>
                      {l.label}
                      <span aria-hidden='true'>↗</span>
                      <span className='sr-only'>(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className='border-t border-line/15'>
        <div className='mx-auto max-w-6xl px-4 pb-24 pt-8 font-mono text-xs uppercase tracking-[0.16em] text-dim sm:px-8'>
          <p>
            © {new Date().getFullYear()} {identity.name}
          </p>
        </div>
      </footer>
    </div>
  );
}
