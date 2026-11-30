# AGENTS.md

Guidance for AI coding agents working in the **Scratch-Off Sim** repository.

## Project Overview

A cozy, hand-painted watercolor scratch-off lottery simulator built with **Vite 6 + React 19 + TypeScript + Tailwind CSS v4**, deployed to **Cloudflare Workers with Static Assets**.

- **Core aesthetic**: Warm 2.5D hand-painted watercolor / paper-cut street-corner shop booth (`public/assets/cozy/*.webp`). Keep all new UI components and ticket designs consistent with this warm paper-cut cartoon style (cream torn-paper borders, brown ink typography, matte watercolor palettes — avoid glossy dark-mode neon gradients).
- **Zero-asset audio**: All sound effects (velocity-modulated scratch ASMR, sparkle chimes, heartbeat tension, celebration fanfares, coin clinks) are synthesized in real time via Web Audio API in `src/engine/audioSynth.ts`.

## Commands

- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build static bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run cf:dev` — Build and run locally with Wrangler
- `npm run deploy` — Build and deploy to Cloudflare Workers (`wrangler deploy`)

Always run `npm run build` after code changes to verify both TypeScript strictness and Vite bundling.

## Architecture & Key Invariants

1. **Strict Fixed Prize Denominations (`src/config/tickets.ts`, `src/engine/ticketGenerator.ts`)**
   - Every winning cell and ticket payout must use `FIXED_PRIZE_AMOUNTS = [10, 20, 50, 100, 200, 500, 1000, 10000]`.
   - Minimum winning payout for any ticket **must be `>= theme.price`** (never award less than the ticket's face value).
2. **Three Non-Overlapping Ticket Mechanics (`src/types/game.ts`)**
   - `three-in-row` (Line match with live 2-of-3 heartbeat tension)
   - `match-number` (Winning numbers match)
   - `target-symbol` (Hunt for a featured lucky icon)
   - Plus `love-coupon` (Hidden surprise reward card triggered every 8th scratched ticket or manually from the shop modal).
3. **High-Frequency Canvas Isolation (`src/components/ScratchZone.tsx`)**
   - Keep pointer tracking, `destination-out` drawing, and 60fps foil shaving particles inside refs/Canvas loops rather than React state.
   - **Cursor Portal Invariant**: The custom desktop tool cursor MUST remain rendered via `createPortal(..., document.body)` so CSS `transform` animations on `TicketCard` (deal, shake, fly-out) never hijack its `position: fixed` containing block.
4. **Card Fly-Out State Cleanup (`src/App.tsx`)**
   - Any code path that deals a new ticket (including `dealLoveCoupon`, `dealNewTicket`, and `resetAll`) MUST reset `exitAnim` to `'none'` so the next card is never left invisible or input-blocked.
5. **Visual Assets Pipeline (`public/assets/cozy/`)**
   - Ship only optimized `.webp` files in `public/assets/cozy/` (chroma-keyed with `ffmpeg colorkey + despill=green` and trimmed with ImageMagick).
   - Never commit large raw `.png` source sprites or Windows `:Zone.Identifier` files into `public/assets/cozy/`.

## Deployment Notes

- Cloudflare Workers Builds deploys automatically on `git push origin main` using `wrangler.jsonc` (`main: "worker/index.ts"`, `assets.directory: "./dist"`).
- `worker/index.ts` serves `/api/health` and delegates all other routes to `env.ASSETS.fetch(request)` with SPA fallback.
