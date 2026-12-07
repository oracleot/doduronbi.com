/**
 * Home-page copy, approved by Damilola on 2026-12-07. Do not add metrics,
 * claims or testimonials without a source from Damilola.
 */

export const identity = {
  name: 'Damilola Oduronbi',
  email: 'doduronbi@gmail.com',
  /** Google Doc. Swap for a PDF in public/ once one exists. */
  resume:
    'https://docs.google.com/document/d/11x_aKqKuolZj3bCXA-_XicOJwGEV8d3d2NvB3nzw8XQ',
};

export const GET_IN_TOUCH = 'Get in touch';

export const hero = {
  title: 'Damilola Oduronbi',
  hello: "I'm Dami.",
  headline: 'I build products.',
  tail: 'And, more importantly, better ways to build them.',
  promise:
    'Software engineering, product thinking and AI-native workflows. From ambiguous problems to working software.',
  ctaWork: 'See my current work',
};

export const clients = {
  label: "Teams I've built with",
  logos: [
    { name: 'AND Digital', src: '/images/clients/And Digital 450.png' },
    { name: 'TotalEnergies', src: '/images/clients/Energy 450.png' },
    { name: 'Lloyds Banking Group', src: '/images/clients/Lloyds Bank.png' },
    { name: 'Heineken', src: '/images/clients/Heineken 450.png' },
    { name: 'Brightpage', src: '/images/clients/Brightpage Image.png' },
    { name: 'Tua', src: '/images/clients/Tua 450.png' },
  ],
};

export const whatIDo = {
  title: 'What I do',
  items: [
    {
      kind: 'Product:',
      title: 'discover, design, ship.',
      text: 'Turning messy operational workflows into tools people use every day: campaign dashboards, inspection comparisons, daily reports.',
    },
    {
      kind: 'Engineering:',
      title: 'reliable software systems.',
      text: "150+ merged pull requests in 16 months across a client's app, data services, end-to-end tests and shared design system.",
    },
    {
      kind: 'AI & delivery:',
      title: 'agentic workflows that ship.',
      text: "AI-assisted since March 2026. When I became the team's only developer, I shipped about 66% more each month. I also build AI features for users and share agent skills with other teams.",
    },
  ],
  cta: 'How I work',
  /** Scopes the proof lines to one project, so they are not read as general claims. */
  source: 'From a recent client project',
};

type NowLink = { label: string; href?: string; external?: boolean };

export const now = {
  title: "What I'm working on now",
  items: [
    {
      meta: 'Client · Aug 2025 to now.',
      title:
        'Subsea operations platform for a major North Sea energy operator.',
      text: [
        "Embedded through AND Digital, building the platform engineers use to plan, cost, run and report subsea inspection campaigns. I've shipped campaign dashboards, inspection comparisons, an in-app AI assistant and contractor daily reports, plus the data services and tests behind them.",
        'I started as one of two developers and have been the only developer since June 2026.',
      ],
      // TODO: link the case study page once it ships.
      links: [
        { label: 'Read the case study', href: '#what-i-do' },
      ] as NowLink[],
    },
    {
      meta: 'Personal · AgentVerse (work in progress).',
      title: 'A 3D studio that teaches agentic development by simulation.',
      text: [
        "I'm building it to teach, in a simulated way, what I learn and use in agentic development: watch an orchestrator split a job, hand the parts to subagents and bring the results back.",
        'It runs in simulation with no API key, or live with OpenAI or OpenRouter.',
      ],
      links: [
        // TODO: link the AgentVerse project page once it ships.
        {
          label: 'See the project',
          href: 'https://github.com/oracleot/agentverse',
          external: true,
        },
        {
          label: 'Code on GitHub',
          href: 'https://github.com/oracleot/agentverse',
          external: true,
        },
      ] as NowLink[],
    },
    {
      meta: 'Volunteer · Software team lead, RCCG Morningstar.',
      title: 'Replacing spreadsheets and group chats with real tools.',
      text: [
        "I lead my church's volunteer software team. The tech team app puts rotas, service rundowns, livestream descriptions and design requests in one place. It also has AI voice detection that shows Bible passages on screen as they're read.",
        'Next is a church management system for members and staff.',
      ],
      // TODO: link the church work page once it ships.
      links: [
        {
          label: 'See the work',
          href: 'https://rccgms-cybertech.vercel.app',
          external: true,
        },
      ] as NowLink[],
    },
  ],
  ctaLead: 'Working on an interesting project?',
};

export const how = {
  title: 'How I work',
  intro: [
    "I don't just use AI agents.",
    'I run a small software factory and keep improving it.',
  ],
  lead: 'Five stages, every project:',
  stages: [
    {
      index: '01',
      name: 'Discover',
      text: 'an agent grills the idea with me (or the client) until the problem and edge cases are agreed, before any code.',
    },
    {
      index: '02',
      name: 'Specify',
      text: "a written spec, or tickets in the team's own template written by a skill I built. Everyone, product owner included, can see exactly what's being built, with no follow-up calls.",
    },
    {
      index: '03',
      name: 'Build',
      text: "the Pi coding agent in dev containers, with my own hooks, skills and extensions. I track token spend per session, and I'm building a tracker for cost per feature.",
    },
    {
      index: '04',
      name: 'Verify',
      text: 'a loop, not a step: reviews after each chunk of work, service-specific checks, then browser QA where it matters.',
    },
    {
      index: '05',
      name: 'Ship and learn',
      text: 'small pull requests, and every lesson goes back into my skills, so the next project starts better.',
    },
  ],
  proof:
    'This is how I shipped about 66% more each month as a sole developer, without the detail slipping.',
  cta: 'See the factory',
  // TODO: link /factory once it ships.
  ctaHref: '#how',
  /** Media control labels, not content. */
  controls: 'Stage playback',
  pause: 'Pause stages',
  play: 'Play stages',
  speed: 'Speed',
  speedNext: 'Change to',
};

export const contact = {
  title: "Let's build something",
  text: "I'm open to product engineering roles at teams going AI-native, in the UK (remote) or hybrid in Edinburgh. I'm also glad to talk agentic workflows.",
  email: 'Email me',
  linkedin: {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/doduronbi/',
  },
  github: { label: 'GitHub', href: 'https://github.com/oracleot' },
  resume: 'Download résumé',
};

export const themeLabels = {
  group: 'Colour theme',
  light: 'Light',
  dark: 'Dark',
  system: 'System',
  switchTo: 'Switch to',
};

export const paletteLabels = {
  button: 'Accent colour',
};
