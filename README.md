# Personal Website

Welcome to my personal website repo! The website aims to serve as a central hub for showcasing my works and sharing things that interest me.

## Tech Stack

The website is built with the following technologies and tools:

- **[Next.js](https://nextjs.org/)**: React-based framework for server-side rendering and static site generation.
- **[Tailwind CSS](https://tailwindcss.com/)**: Utility-first CSS framework for responsive and modern design.
- **[shadcn/ui](https://ui.shadcn.com/)**: For elegant and accessible UI components.
- Other supporting libraries for cool features, to enhance functionality and performance.

## Home page

The home page is `src/app/page.tsx`, built from `src/components/home/`:

- `copy.ts`: all home-page copy (approved by Damilola on 2026-12-07) and the links. Links marked `TODO` point at a home section or an external site until their own pages ship.
- `theme.css` and `accents.ts`: the light and dark themes and the five accent presets. The choice is stored in `localStorage` (`theme`, `accent`) and applied before first paint by the inline script in `ThemeToggle.tsx`.
- `Clients.tsx`: the client logo band (files in `public/images/clients/`).
- `HowIWork.tsx` and `PlateStack.tsx`: the five stages, with play, pause and speed controls. The plate images in `public/images/home-stack/` come from `scripts/cut-plates.cjs`.

Motion respects `prefers-reduced-motion`.

## Deployment

The website is deployed on **[Vercel](https://vercel.com/)**, ensuring fast and reliable delivery.

## Contact

For more information or to connect with me, visit my **[profile](https://github.com/oracleot)**.
