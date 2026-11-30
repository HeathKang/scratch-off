# 🪙 Scratch-Off Sim (幸运刮刮乐)

A cozy, hand-painted watercolor **scratch-off lottery simulator** built for the web — focused on ultra-tactile scratching physics, velocity-coupled ASMR audio, and joyful jackpot celebrations.

## ✨ Key Features

- **2.5D Cozy Watercolor Shop Booth**: Layered hand-painted desk background with interactive transparent WebP props — waving Lucky Cat (toggles Lucky Mode), Discard Pile, Winning Binder Clip Stand (displays live highest win), Glass Coin Jar, and a Wooden Tool Tray.
- **Tactile Dual-Layer Canvas Scratch Engine**:
  - Matte watercolor paper foil with embossed cartoon stars (`★ ★ ★`), organic jagged brush edges, and 60fps foil shaving particles.
  - Three selectable hand-painted scratching tools (**Vintage Coin**, **Metal Scraper**, **Triangle Pick**) with distinct brush widths, audio timbres, and portaled sprite cursors.
  - Real-time **Web Audio API** synthesizer (zero external audio files): velocity-modulated bandpass-filtered scraping noise, instant sparkle chimes when winning cells peek out, tense double-beat heartbeat on 2-in-a-row near-misses, and multi-tier celebration fanfares + coin clinks.
  - Mobile-friendly touch controls (`touch-action: none`) and Vibration API haptic feedback.
- **3 Distinct Ticket Models + Secret Surprise Card**:
  1. **Super Lucky · 3-in-a-Row (¥20)** — Match 3 identical icons horizontally, vertically, or diagonally. Features live 2-of-3 "listening" heartbeat tension.
  2. **Fortune Numbers · 777 (¥10)** — Match any cell number to the top winning numbers to claim the prize below.
  3. **Treasure Hunt · Target Icon (¥50)** — Find the ticket's featured lucky symbol to win each matching cell's prize.
  4. **Hidden Love Coupon (Free Drop)** — Automatically drops every 8th scratched card (or manually via the ticket shop) with customizable real-life reward coupons.
- **Authentic Fixed Prize Denominations**: All prizes strictly use standard lottery denominations (`¥10, ¥20, ¥50, ¥100, ¥200, ¥500, ¥1,000, ¥10,000`), and any winning ticket always pays at least its face value.
- **Fly-Out Card Animations & Local Persistence**: Finished tickets arc into the Discard Pile (loss) or Winning Binder Clip (win). Balance, stats, and history persist in `localStorage` with a two-step confirmation reset button inside the Ledger modal.

## 🛠️ Tech Stack

- **Frontend**: Vite 6, React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Graphics & Audio**: Native HTML5 Canvas 2D (dual-layer foil + particles), Web Audio API real-time synthesizer
- **Hosting**: Cloudflare Workers with Static Assets (`wrangler.jsonc` + `worker/index.ts`)

## 🚀 Local Development

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## ☁️ Cloudflare Deployment

This project uses **Cloudflare Workers + Static Assets** (`wrangler.jsonc` serving `./dist` via `ASSETS` binding alongside `worker/index.ts`).

- **GitHub Integration (Recommended)**: Connect the repository in **Cloudflare Dashboard → Workers & Pages → Create → Import a repository** with:
  - Build command: `npm run build`
  - Deploy command: `npx wrangler deploy`
- **Manual CLI Deploy**:
  ```bash
  npx wrangler login
  npm run deploy
  ```

## 📁 Project Structure

```text
scratch-off/
├── public/assets/cozy/        # Optimized WebP layered watercolor sprites & desk background
├── src/
│   ├── config/tickets.ts      # Fixed prize tiers, 3 ticket models, tools, love coupons
│   ├── engine/
│   │   ├── audioSynth.ts      # Web Audio ASMR scratch noise, heartbeat & celebration synth
│   │   ├── foilRenderer.ts    # Matte watercolor foil coating renderer
│   │   └── ticketGenerator.ts # Ticket generation for 3-in-a-row, number match, target icon & coupons
│   ├── components/
│   │   ├── ScratchZone.tsx    # Dual-layer Canvas scratcher, particles & portaled tool cursor
│   │   ├── TicketCard.tsx     # Paper-cut cartoon ticket renderer & fly-out animations
│   │   ├── CelebrationModal.tsx
│   │   └── ConfettiCanvas.tsx # Fullscreen gold coin & confetti fountain
│   ├── hooks/useGameStorage.ts # localStorage wallet, stats, history & resetAll
│   └── App.tsx                # 2.5D cozy shop booth layout & modals
├── worker/index.ts            # Cloudflare Worker entry (/api/health + SPA asset fallback)
└── wrangler.jsonc             # Cloudflare Workers Static Assets configuration
```
