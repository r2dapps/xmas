# Noel Together — Shared 3D Christmas Tree & Bethlehem Star Journey

![Noel Together Social Banner](./public/og-banner.jpg)

**Live Demo:** [https://r2dapps.github.io/xmas/](https://r2dapps.github.io/xmas/)

**Noel Together** is an offline-first, 100% static 3D Christmas Tree progressive web app (PWA) built for couples across distance, families without a physical tree, and churches celebrating Christmas together — with zero accounts, zero servers, and complete privacy.

---

## Key Features

- **Photorealistic 3D Evergreen & Winter Village**: Three selectable tree varieties (*Nordic Spruce*, *Alpine Fir*, *Frosted Cedar*), Santa's snow-roofed cottage with glowing windows, a crimson and brass gift sleigh cart, warm fairy lights, and a radiant Bethlehem Star topper.
- **Branch-Tip Ornaments & Multi-Size Gifts**: Attach baubles, velvet poinsettias, pinecones, bells, bows, stars, angels, and lockets, plus multi-sized gift boxes and cards beneath the tree. Includes a 58-item cascading Auto-Decorate Demo.
- **25-Day Bethlehem Star Journey Map**: Follow Dec 1 through Dec 25 across stations from Prophecy to the Manger in English and Telugu (`తెలుగు`), paired with an interactive Dec 1–25 tree-growth calendar.
- **Daily Carols & Dec 25 Jingle Bells**: Procedural Web Audio chimes that play daily Advent melodies and switch to *Jingle Bells* and *Joy to the World* on Christmas Day.
- **WebAR & Live Camera Day-Post Studio**: Overlay the live 3D tree onto your camera (with native WebXR `immersive-ar` when supported) and capture framed Day-Wise Advent photo cards ready to share.
- **Encrypted Solo & Live P2P Together Vaults**: Lock privately with a 4-digit PIN (default `0000`) encrypted via IndexedDB AES-GCM, or pair directly peer-to-peer over WebRTC DataChannels with local time-zone awareness and bilingual scripture whispers.
- **Universal Church & Fellowship Sharing**: Customize any fellowship name and greeting, generate printable QR posters, launch Sanctuary view, or copy share links — with no hardcoded congregation branding.
- **Installable PWA & Rich Social Previews**: Full offline caching via `vite-plugin-pwa`, maskable and iOS app icons, and Open Graph / Twitter Card metadata for WhatsApp, Discord, LinkedIn, Telegram, Facebook, Instagram, and Snapchat.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI Framework | React 19, TypeScript, Tailwind CSS v4, Motion |
| 3D & AR | Three.js, WebXR (`immersive-ar`) |
| Audio | Procedural Web Audio API |
| Persistence & Sync | IndexedDB (AES-GCM encrypted), WebRTC DataChannels |
| Build & PWA | Vite 8, `vite-plugin-pwa` (Workbox) |
| Hosting | GitHub Pages via GitHub Actions |

---

## Local Development

```bash
npm install
npm run dev
```

To type-check and build for production:

```bash
npm run lint
npm run build
```

To build for a custom subpath:

```bash
VITE_BASE_PATH=/xmas/ npm run build
```

---

## Automated GitHub Pages Deployment

Pushes to `main` automatically trigger [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which installs dependencies, builds the static PWA bundle with `VITE_BASE_PATH="/xmas/"`, and deploys `dist/` to GitHub Pages at:

[https://r2dapps.github.io/xmas/](https://r2dapps.github.io/xmas/)

---

## Music & Audio Credits

- **Default Ambience**: Built-in procedural Web Audio Advent chimes, *Silent Night*, *Joy to the World*, and *Jingle Bells*.
- **Optional Jesus Songs Collection**: Dynamically loaded from `public/Jesus_songs/` via build-time manifest generation (no hardcoded track names; drop `.mp3`, `.wav`, `.ogg`, or `.m4a` files into `public/Jesus_songs/` to add tracks). Selectable in **Settings** without preloading on initial page visit.
- **Original Worship & Christmas Artists Credited**: Hosanna Ministries, Raj Prakash Paul & Jessy Paul, Giftson Durai, Sharon Sisters, Joshua Shaik, Joshua Gariki, Prabhu Pammi, Akshaya Praveen, Ps. Enosh Kumar, and A.B. Masilamani.

