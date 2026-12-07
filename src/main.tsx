import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

type SeasonalIconMode = 'xmas' | 'newyear' | 'default';

function getSeasonalIconMode(now: Date = new Date()): SeasonalIconMode {
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();
  if (month === 11 && day >= 23 && day <= 27) {
    return 'xmas';
  }
  if ((month === 11 && day === 31) || (month === 0 && (day === 1 || day === 2))) {
    return 'newyear';
  }
  return 'default';
}

function applySeasonalPwaIcons(): void {
  const mode = getSeasonalIconMode();
  if (mode === 'default') return;

  const base = import.meta.env.BASE_URL || '/';
  const icon192 = `${base}pwa-${mode}-192x192.png`;
  const icon512 = `${base}pwa-${mode}-512x512.png`;
  const appleIcon = `${base}apple-touch-icon-${mode}.png`;

  const faviconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (faviconEl) {
    faviconEl.type = 'image/png';
    faviconEl.href = icon192;
  }

  const appleEl = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (appleEl) {
    appleEl.href = appleIcon;
  }

  const manifestData = {
    id: base,
    name:
      mode === 'xmas'
        ? 'Noel Together — Christmas Edition'
        : 'Noel Together — New Year Edition',
    short_name: 'NoelTogether',
    description:
      'Decorate one shared 3D Christmas tree together across any distance and time zone.',
    theme_color: '#0B1F15',
    background_color: '#0B1F15',
    display: 'standalone',
    start_url: base,
    scope: base,
    icons: [
      {
        src: new URL(icon192, window.location.href).href,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: new URL(icon512, window.location.href).href,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };

  const manifestBlob = new Blob([JSON.stringify(manifestData)], {
    type: 'application/manifest+json',
  });
  const manifestUrl = URL.createObjectURL(manifestBlob);
  let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    document.head.appendChild(manifestLink);
  }
  manifestLink.href = manifestUrl;
}

if (typeof window !== 'undefined') {
  applySeasonalPwaIcons();
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkForUpdates = () => {
        if (navigator.onLine) {
          void registration.update();
        }
      };

      window.addEventListener('online', checkForUpdates);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdates();
        }
      });
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
