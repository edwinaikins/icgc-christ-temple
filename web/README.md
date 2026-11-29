# ICGC Christ Temple — Website (frontend)

React 19 + Vite 6 + Tailwind CSS v4 + Motion, styled after the De Elites Family site
and recoloured in the ICGC brand (emerald green `#0C5A34` + gold `#D4AF37`, sampled
from the official logo).

The content comes from a **separate CMS backend** over a small JSON API. If no
backend is configured, the site runs on the built-in content in
`src/data/defaults.ts`, so it works from day one.

## Run

```bash
npm install
cp .env.example .env        # set VITE_API_URL when the CMS is up
npm run dev                 # http://localhost:5173
npm run build               # → dist/
```

Deploy `dist/` anywhere static. For **Vercel**, import the repo (framework: Vite) and set
`VITE_API_URL` under Environment Variables. `vercel.json` already handles SPA rewrites.

## Project layout

```
src/
  App.tsx                    page composition + loading screen
  lib/api.ts                 fetch helpers — the only file that talks to the backend
  context/ContentContext.tsx loads /api/site, merges it over defaults
  components/
    Navbar, Hero, WhoWeAre, OurStory, ServiceTimes, Events, NextSteps,
    Watch, Give, Contact, Footer, NextServiceBanner
    Icon.tsx                 name → lucide icon map (CMS sends icon names)
    SectionHeader.tsx        shared section header + Reveal animation
public/
  logo.png, favicon-*.png    ICGC logo (transparent)
```

## CMS API contract

See the root README — the backend lives in `../cms`, and the shared content model is `../shared/types.ts`.

## Brand tokens (`src/index.css`)

| Token | Value | Use |
|---|---|---|
| `gold` / `gold-dark` | `#D4AF37` / `#AA820A` | accents, CTAs, headings |
| `emerald` / `emerald-light` | `#0C5A34` / `#13804A` | glows, borders, give panel |
| `ink` | `#050E09` | page background |
| `card` | `#0B1A12` | card surfaces |
| `deep` | `#030906` | footer |
| `line` | `#15291E` | borders |
