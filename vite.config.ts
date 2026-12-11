import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const rootDir = import.meta.dirname;

const CURATED_SONG_TITLES: Record<string, string> = {
  'andaal-taar-cover': 'Andaal Taar (Christmas Cover) — A.B. Masilamani',
  'bangaram-adugaledu': 'Bangaram Adugaledu — Raj Prakash Paul & Jessy Paul',
  'giftson-durai-aashalanni': 'Aashalanni — Giftson Durai',
  'hosanna-ministries-30thalbum-manoharuda': 'Manoharuda Aanandam Neelone — Hosanna Ministries',
  'knulee-cuusee-kanule-chuse': 'Kanule Chuse — Akshaya Praveen',
  'lokaalanele-naadhudu': 'Lokaalanele Naadhudu — Joshua Shaik',
  'naa-niitisuuryuddaa': 'Naa Neethi Suryuda — Hosanna Ministries',
  'nanna-naannaa': 'Nanna (Telugu) — Ps. Enosh Kumar',
  'redu-nedu-janiyinchinadu': 'Nedu Janiyinchinadu — Prabhu Pammi',
  'sada-kaalamu-neetho-nenu': 'Sada Kaalamu Neetho Nenu — Yessiah',
  'sandhadi2-joyful-noise': 'Sandhadi (Joyful Noise Christmas Folk)',
  'sharon-sisters-velasenule': 'Velasenule — Sharon Sisters',
  'vccindi-krisms-vccindi': 'Vachindhi Christmas Vachindhi — Joshua Gariki',
  'veyi-kallatho': 'Veyi Kallatho — Raj Prakash Paul & Jessy Paul',
  'yesu-rakthame': 'Yesu Rakthame — Raj Prakash Paul & Jessy Paul',
};

function formatSongTitle(filename: string): string {
  const lower = filename.toLowerCase();
  for (const [prefix, title] of Object.entries(CURATED_SONG_TITLES)) {
    if (lower.startsWith(prefix)) return title;
  }
  const cleaned = filename
    .replace(/\.(mp3|wav|ogg|m4a|aac)$/i, '')
    .replace(/-[a-z0-9]{8,12}-\d+-ytshorts\.savetube\.me$/i, '')
    .replace(/-\d+-ytshorts\.savetube\.me$/i, '')
    .replace(/\b(official-music-video|4k|latest-new)\b/gi, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function buildJesusSongsManifest(songsDir: string, base: string) {
  if (!fs.existsSync(songsDir)) return [];
  return fs
    .readdirSync(songsDir)
    .filter((file) => /\.(mp3|wav|ogg|m4a|aac)$/i.test(file))
    .sort((a, b) => a.localeCompare(b))
    .map((file, idx) => ({
      id: `jesus_${idx}`,
      name: formatSongTitle(file),
      url: `${base}Jesus_songs/${encodeURIComponent(file)}`,
    }));
}

export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;

  return {
    base: normalizedBase,
    build: {
      rollupOptions: {
        output: {
          manualChunks: (id) => {
            if (id.includes('node_modules/three')) {
              return 'three-vendor';
            }
            if (id.includes('node_modules/react')) {
              return 'react-vendor';
            }
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'apple-touch-icon-xmas.png',
          'apple-touch-icon-newyear.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'pwa-xmas-192x192.png',
          'pwa-xmas-512x512.png',
          'pwa-newyear-192x192.png',
          'pwa-newyear-512x512.png',
        ],
        manifest: {
          id: normalizedBase,
          name: 'Noel Together — Shared Christmas Tree',
          short_name: 'NoelTogether',
          description:
            'Decorate one shared 3D Christmas tree together across any distance and time zone.',
          theme_color: '#0B1F15',
          background_color: '#0B1F15',
          display: 'standalone',
          start_url: normalizedBase,
          scope: normalizedBase,
          icons: [
            {
              src: `${normalizedBase}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${normalizedBase}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${normalizedBase}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/og-banner.png'],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'pages-cache',
                networkTimeoutSeconds: 3,
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      {
        name: 'jesus-songs-manifest',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url && req.url.endsWith('/Jesus_songs/manifest.json')) {
              const songsDir = path.resolve(rootDir, 'public/Jesus_songs');
              const tracks = buildJesusSongsManifest(songsDir, normalizedBase);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(tracks));
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const songsDir = path.resolve(rootDir, 'public/Jesus_songs');
          const distSongsDir = path.resolve(rootDir, 'dist/Jesus_songs');
          if (fs.existsSync(songsDir)) {
            fs.mkdirSync(distSongsDir, { recursive: true });
            const tracks = buildJesusSongsManifest(songsDir, normalizedBase);
            fs.writeFileSync(
              path.resolve(distSongsDir, 'manifest.json'),
              JSON.stringify(tracks, null, 2),
            );
          }
        },
      },
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
