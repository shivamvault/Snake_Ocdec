# Serpent

A sleek, responsive, 60fps arcade Snake game featuring **Quantum Phase-Shift**, **Linked Warp Portals**, **Real-Time 1v1 Rooms**, **Global Live Chat with 1v1 Challenges**, and a **Global Leaderboard**—ready for **Vercel**.

---

## Features

- **Core & Unique Mechanics**
  - **Quantum Phase-Shift (`Space`)**: Spend Phase Energy to ghost through your own body and wrap around walls (with a 2-tick exit grace window).
  - **Linked Warp Portals**: Rotating pairs of portals transport your snake across the board while preserving momentum.
  - **Tail-Graze Combo**: Skim adjacent to your own body to charge Phase Energy and build up to an `8x` Combo multiplier.
  - **Special Orbs**: Red Apples (`+10` × combo), Cyan Phase Crystals (`+45%` Phase Energy & slight slow-down), and Golden Fever Stars (`3x` points + full Phase).
  - **Tactile Visuals**: 60fps sub-cell interpolation, digestive gulp wave along the body, flicking forked tongue, and live danger-sense warning ring.

- **Real-Time 1v1 & Social**
  - **1v1 Online Rooms**: Create a 6-character room code or accept a **⚔ Challenge 1v1** directly from Global Chat.
  - **Live Chat**: Global chat when idle; automatically switches to private 1v1 Room chat inside a match, complete with quick reactions (`GG`, `Nice!`, `Rematch?`).
  - **No-Login Identity & Streaks**: Persistent `serpent_uid` cookie + `localStorage` tracking for your player tag, **Daily Play Streak**, and **1v1 Win Streak**.
  - **Global & Local Leaderboard**: Top scores synced via `/api/leaderboard` with automatic `localStorage` fallback offline.

- **Customization & Controls**
  - **4 Difficulties**: `Chill`, `Standard`, `Hard` (obstacles), `Insane` (more obstacles + 2 portal pairs).
  - **3 Modes**: `Rift`, `Zen` (wall wrap), `Classic`.
  - **3 Appearances**: `Dark`, `Light`, and `Snake` (classic green).
  - **3 Accents**: `Emerald`, `Cobalt`, `Amber`.
  - **Snake Skins, Board Sizes & Turf**: `Smooth` / `Viper` / `Wire` skins, `18×18` / `24×24` / `30×30` grids, and `Checker` / `Dots` / `Clean` turf.
  - **Mobile-Friendly**: Responsive `100dvh` layout, swipe-to-turn, and zero-latency `pointerdown` touch D-pad.

---

## Controls

| Key | Action |
| :--- | :--- |
| `WASD` / `Arrow Keys` | Move |
| `Space` | Activate Quantum Phase (or Start) |
| `P` / `Esc` | Pause / Resume |
| `R` | Quick Restart |
| `O` | Open 1v1 Online Rooms |
| `L` | Open Leaderboard |
| `T` | Cycle Appearance (`Dark` / `Light` / `Snake`) |
| `M` | Mute / Unmute Procedural Audio |

---

## Local Development

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser.

---

## Deploying to Vercel

1. Import the repository (`https://github.com/shivamvault/Snake_Ocdec`) in [Vercel](https://vercel.com).
2. Connect **Upstash Redis** (or **Vercel KV**) under **Storage / Integrations** so `KV_REST_API_URL` & `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`) are configured for cross-user persistence.
3. Redeploy to activate the environment variables.

---

## Project Structure

```text
├── index.html          # App layout, sidebar, board, and right-side chat/leaderboard
├── style.css           # Matte Dark, Light, and Green Snake themes + responsive rules
├── game.js             # 60fps interpolated engine, Web Audio SFX, and 1v1/chat client
├── server.js           # Local dev HTTP server mirroring Vercel API routes
├── vercel.json         # Vercel routing configuration
└── api/
    ├── _store.js       # Upstash Redis / Vercel KV helper with in-memory fallback
    ├── profile.js      # No-login cookie profile & streak tracking
    ├── leaderboard.js  # Global leaderboard API
    ├── room.js         # 1v1 room lifecycle & live standings
    └── chat.js         # Global & 1v1 room live chat + 1v1 challenges
```
