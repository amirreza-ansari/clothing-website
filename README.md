# لامرد لپ‌تاپ

Persian-first e-commerce foundation for laptops, hardware, and accessories.

## Stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4 with RTL-aware semantic tokens
- Radix UI primitives and Lucide icons
- Mongoose for MongoDB on Liara
- Vazirmatn bundled locally with its OFL license

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `MONGODB_URI` in `.env.local` with the database name included in the URI.
Never prefix it with `NEXT_PUBLIC_`; the connection helper is server-only.

## Scripts

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run db:check
npm run db:seed:landing
npm run build
npm run test:ui
```

`db:check` loads `.env.local`, opens the shared connection, issues a read-only `ping`, and closes it. `db:seed:landing` deletes existing categories/products and inserts the Persian demo dataset for the landing page. `test:ui` expects `npm run dev` on `http://127.0.0.1:3000` and uses the system Chromium at `/usr/bin/chromium` because the Playwright browser CDN is not reachable from this network.
`dev` and `build` use Webpack because Turbopack workers cannot bind ports in this sandbox; remove the flags on unrestricted machines if preferred.

## RTL and Design Conventions

- Root document is `lang="fa-IR"` with `dir="rtl"`.
- Prices are already in Tomans; `formatToman()` only localizes digits and adds `تومان`.
- Use semantic Tailwind tokens from `src/app/globals.css`, including `.dark` overrides.
- Isolate Latin model names and email inputs with `<bdi dir="ltr">` or `dir="ltr"`.
- Prefer Server Components; add `"use client"` only for interactive primitives.
