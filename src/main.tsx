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
