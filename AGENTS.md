# AGENTS.md — Project Blueprint & AI Context

## 1. Project Overview

**Project Name:** Lapiran (لپ ایران)
**Language / Localization:** Persian (Farsi - `fa-IR`) with native Right-to-Left (RTL) layout.
**Domain/Niche:** Specialized Iranian E-commerce platform for laptops, hardware, accessories, and tech products.

---

## 2. Tech Stack & Infrastructure

- **Framework:** Next.js (Latest App Router architecture, React 18/19, Server Components & Server Actions).
- **Styling & UI:** Tailwind CSS (configured with RTL support via `tailwindcss-flip` or standard RTL utilities), Shadcn UI / Radix Primitives, Lucide Icons, Framer Motion for smooth animations.
- **Font:** Vazirmatn / Shabnam / Yekan Bakh (optimized Farsi Webfont).
- **Database:** MongoDB (via Mongoose ODM or native MongoDB client).
- **State Management:** Zustand / TanStack Query (React Query) for client-side state & caching.
- **Hosting / Deployment:** **Liara** (Iranian Cloud Platform — PaaS) with Docker/Next.js runtime and managed MongoDB.
- **Payment Gateway:** **ZarinPal** (Primary online gateway with Sandbox support) + **SnappPay** (BNPL / Installment integration capability).

---

## 3. Brand Identity & Design System

- **Primary Color:** Electric Cyber Blue (`#0066FF`) — Trust, modern tech, high performance.
- **Accent Color:** Vibrant Orange (`#FF6B00`) — Call-to-Actions (CTAs), discount badges, flash sales.
- **Background Palette:**
  - Dark Mode: Dark Slate (`#0D1117`) with glassmorphism cards (`rgba(255, 255, 255, 0.05)`).
  - Light Mode: Clean White / Titanium Gray (`#F8FAFC`).
- **Typography:** Persian-first typography with Farsi digits conversion for prices (`۱۲,۵۰۰,۰۰۰ تومان`).
- **UI Language:** Persian (Farsi) text strings, RTL alignments for grids, sidebars, mega menus, and checkout forms.

---

## 4. Key Core Features & Architecture

1. **Header & Navigation:**
   - Multi-level interactive 3-column Mega Menu (Categories -> Subcategories -> Items/Accessories).
   - Instant search modal with Farsi search & filters.
   - User profile dropdown & live mini-cart drawer.
2. **Product Catalog & Filtering:**
   - Sticky sidebar filter (CPU, GPU, RAM, Price slider in Tomans, Brands).
   - Grid layout with badges (Discount %, Warranty, Stock status).
3. **Product Detail Page (PDP):**
   - High-res image gallery, specs table, user reviews, Q&A section, sticky "Add to Cart" bar.
4. **Checkout & Payment Flow:**
   - **Cart (`/cart`):** Item list, warranty/insurance add-ons, price summary.
   - **Shipment (`/checkout/shipping`):** Address selection, shipping provider (Pishaz, Tipax, Express Delivery), calendar date-picker for delivery slots.
   - **Payment (`/checkout/payment`):** ZarinPal gateway redirect, discount coupon input, SnappPay installment selection.
5. **Authentication & User Portal:**
   - Mobile OTP (SMS authentication via Iranian SMS providers like Kavenegar/Ghasedak) + Password fallback.
   - Order tracking panel with status indicators.

---

## 5. Development Guidelines for AI Agents

1. **RTL First:** Always structure HTML/Tailwind classes with RTL support (`space-x-reverse`, `pr-`, `pl-`, `text-right`).
2. **Localization:** All display text MUST be in Persian (Farsi). Prices must be displayed in Tomans (تومان) with comma separators (`.toLocaleString('fa-IR')`).
3. **Server Components vs Client Components:** Use Server Components by default for SEO & speed. Mark components with `'use client'` only when state/interactivity (forms, dropdowns, cart actions) is required.
4. **Environment Variables:**
   - `MONGODB_URI`: Connection string for MongoDB on Liara.
   - `ZARINPAL_MERCHANT_ID`: Merchant key for ZarinPal integration.
   - `NEXTAUTH_SECRET` / JWT secret.
   - `KAVENEGAR_API_KEY`: For SMS OTP verification.

---

## 6. Step-by-Step Implementation Roadmap

- [x] **Phase 1:** Project Initialization (Next.js, Tailwind CSS RTL, Font setup, MongoDB connection setup).
- [x] **Phase 2:** Database Models & Schemas (User, Product, Category, Order, Review).
- [ ] **Phase 3:** Core Layout & Navigation (Header, Footer, 3-level Mega Menu, Dark/Light mode toggle).
- [ ] **Phase 4:** Product Catalog, Filtering, & Search Routes.
- [ ] **Phase 5:** Product Detail Page (PDP) & Image Gallery.
- [ ] **Phase 6:** Shopping Cart & LocalStorage/Database Sync.
- [ ] **Phase 7:** Checkout Flow & ZarinPal Payment Gateway Integration.
- [ ] **Phase 8:** User Authentication (Mobile OTP) & Order Dashboard.
- [ ] **Phase 9:** Deployment setup for Liara Cloud Platform.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
