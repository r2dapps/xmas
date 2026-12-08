# Noel Together — Shared 3D Christmas Tree & Bethlehem Star Journey

![Noel Together Social Banner](./public/og-banner.jpg)

**Live App:** [https://r2dapps.github.io/xmas/](https://r2dapps.github.io/xmas/)

**Noel Together** is an offline-first, 100% static 3D Christmas Tree progressive web app (PWA) built for couples across distance, families, and churches celebrating the birth of Jesus Christ together — with zero accounts, zero servers, and complete privacy.

---

## Key Features

- **Dual 3D Evergreen Base Trees & 5 Styles**: Choose between *Classic Pine* and *Feathered Frond* base silhouettes paired with 5 tree styles (*Nordic Spruce*, *Alpine Fir*, *Frosted Cedar*, *Feathered Emerald*, *Gilded Pine*) inside a snowy winter valley with a 5-tier instanced pine forest, Santa's glowing timber cottage, gift sleigh, stone viaduct, grand entrance archway, snowman, and two animated express trains with dual-train follow cameras.
- **6 Sky Themes & 6 Ground Themes**: Switch sky atmospheres (*Evening*, *Midnight*, *Sunset*, *Aurora*, *Dawn Rose*, *Starlit Velvet*) with periodic Christmas Eve starlight fireworks, and ground themes (*Theme Plaza*, *Snow Meadow*, *Starlight Ice*, *Candle Village*, *Frozen Lake*, *Pine Hills*) directly from the *Quick Themes* submenu or Settings.
- **6 Light Color Themes, 5 Animations & 3 Garland Designs**: Customize tree fairy lights across 6 palettes (*Warm Champagne Gold*, *Classic Multicolor*, *Noel Crimson & Gold*, *Frosted Winter Ice*, *Aurora Emerald & Gold*, *Candy Cane Red & Pearl*), 5 motion modes (*Warm Twinkle*, *RGB Running Chase*, *Vertical Wave*, *Gentle Breathing*, *Starlight Sparkle*), and 3 garland layouts (*Classic Spiral*, *Vertical Cascade Strands*, *Concentric Ring Tiers*).
- **15+ Ornaments, Gifts & Shared Notes**: Place unlimited baubles, poinsettias, pinecones, bells, bows, stars, angels, lockets, candy canes, crystal snowflakes, stockings, and multi-sized gift boxes/cards. Multiple members can append named notes under the same ornament. Includes a Random Preview Demo with a smooth Catmull-Rom jib camera reveal.
- **Multi-Member Together Rooms & Live Voice Chat**: Pair via 5-character room codes or shareable `?room=XXXXX` links over PeerJS (with Google/Cloudflare/Twilio STUN + OpenRelay TURN for cross-Wi-Fi, hotspot, and local Wi-Fi). Members get holiday avatar icons, and the room host has icon-only mic mute and kick controls.
- **Advent Devotional & Bilingual Scripture (EN + తెలుగు)**: Walk Dec 1 through Dec 25 from Prophecy to the Manger with bilingual verses, Christmas meaning reflections, Prayer Focus, and daily procedural chimes.
- **Custom Audio Playlist & Compact Mini Player**: Play built-in procedural carols, add multiple local audio files from device storage (persisted in IndexedDB), or enable the optional *Jesus Songs* folder collection in Settings — controlled from a compact disc/timeline/next/prev mini player.
- **Social Greeting Cards (9:16, 1:1, 4:5), MP4 Video Recording & WebAR**: Capture framed Christmas greeting cards with 3 border/pattern themes for Stories, WhatsApp Status, and Reels, record canvas video clips (MP4/WebM), or overlay the 3D tree onto your camera with WebAR ground contact shadow (and native WebXR `immersive-ar` when supported).
- **Church & Fellowship Sharing**: Customize church name, greeting, service time, and pastor note, generate printable QR posters, and launch Sanctuary view.
- **Dynamic Seasonal PWA & Wake Lock**: Automatically switches PWA icons for Christmas (Dec 23–27) and New Year (Dec 31 – Jan 2) without reinstalling, keeps the screen awake during viewing, and updates automatically on reconnect.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI Framework | React 19, TypeScript, Tailwind CSS v4, Motion |
| 3D & AR | Three.js, WebXR (`immersive-ar`), `ShadowMaterial` |
| Audio | Procedural Web Audio API + IndexedDB Custom Playlist + Dynamic `Jesus_songs` Manifest |
| P2P & Voice | PeerJS (DataChannels + MediaConnection voice), STUN + OpenRelay TURN |
| Persistence | IndexedDB (AES-GCM encrypted Solo & Together vaults) |
| Build & PWA | Vite 8, `vite-plugin-pwa` (Workbox `NetworkFirst` navigation) |
| Hosting | GitHub Pages via GitHub Actions |

---

## Local Development

```bash
npm install
npm run dev
```

To type-check, run unit tests, and build for production:

```bash
npm run lint
npx tsx src/utils/christmasLogic.test.ts
VITE_BASE_PATH=/xmas/ npm run build
```

---

## Automated GitHub Pages Deployment

Pushes to `main` automatically trigger [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the static PWA bundle with `VITE_BASE_PATH="/xmas/"` and publishes `dist/` to:

[https://r2dapps.github.io/xmas/](https://r2dapps.github.io/xmas/)

---

## Music & Audio Credits

- **Default Ambience**: Built-in procedural Web Audio Advent chimes, *Silent Night*, *Joy to the World*, and *Jingle Bells*.
- **Optional Jesus Songs Collection**: Dynamically loaded from `public/Jesus_songs/` via build-time manifest generation (no hardcoded track names; drop `.mp3`, `.wav`, `.ogg`, or `.m4a` files into `public/Jesus_songs/` to add tracks). Selectable in **Settings** without preloading on initial page visit.
- **Original Worship & Christmas Artists Credited**: Hosanna Ministries, Raj Prakash Paul & Jessy Paul, Giftson Durai, Sharon Sisters, Joshua Shaik, Joshua Gariki, Prabhu Pammi, Akshaya Praveen, Ps. Enosh Kumar, and A.B. Masilamani.
