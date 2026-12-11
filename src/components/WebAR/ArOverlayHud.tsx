import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  RefreshCw,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { ADVENT_BIBLE_DAYS } from '../../data/bibleVerses';
import { captureSceneJpg, downloadJpgDataUrl } from '../../services/snapshotService';

interface ArOverlayHudProps {
  selectedDay: number;
  onChangeDay: (day: number) => void;
  demoActive: boolean;
  onToggleDemo: () => void;
  facingMode: 'environment' | 'user';
  onToggleFacingMode: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  captureTreeCanvas: () => string | null;
  onLaunchWebXr: (
    overlayEl: HTMLElement | null,
    onSessionEnd?: () => void,
  ) => Promise<{ ok: boolean; end?: () => Promise<void>; error?: string }>;
  dedication: string;
  onExitAr: () => void;
  onToast: (msg: string) => void;
}

export const ArOverlayHud: React.FC<ArOverlayHudProps> = ({
  selectedDay,
  onChangeDay,
  demoActive,
  onToggleDemo,
  facingMode,
  onToggleFacingMode,
  videoRef,
  captureTreeCanvas,
  onLaunchWebXr,
  dedication,
  onExitAr,
  onToast,
}) => {
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFallbackReason, setCameraFallbackReason] = useState<string | null>(null);
  const [xrSupported, setXrSupported] = useState(false);
  const [xrActive, setXrActive] = useState(false);
  const [xrNotice, setXrNotice] = useState<string | null>(null);
  const [busySnap, setBusySnap] = useState(false);
  const [lastCapturedUrl, setLastCapturedUrl] = useState<string | null>(null);
  const [sharedOk, setSharedOk] = useState(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const xrEndRef = useRef<(() => Promise<void>) | null>(null);

  // Check native WebXR immersive-ar availability & cleanup active session on unmount
  useEffect(() => {
    const xrNav = navigator as Navigator & {
      xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
    };
    if (xrNav.xr?.isSessionSupported) {
      xrNav.xr
        .isSessionSupported('immersive-ar')
        .then((ok) => setXrSupported(ok))
        .catch(() => setXrSupported(false));
    }
    return () => {
      if (xrEndRef.current) {
        void xrEndRef.current();
        xrEndRef.current = null;
      }
    };
  }, []);

  // Start universal live camera backdrop stream cleanly
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    const startCamera = async () => {
      setCameraFallbackReason(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraFallbackReason('Live camera unavailable — twilight room studio backdrop active.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraReady(true);
        }
      } catch {
        setCameraReady(false);
        setCameraFallbackReason(
          'Camera access not active — using winter twilight AR backdrop for photo posts.',
        );
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode, videoRef]);

  const entry = ADVENT_BIBLE_DAYS[selectedDay - 1] ?? ADVENT_BIBLE_DAYS[0];
  const dayLabel = `Dec ${selectedDay} · ${entry.referenceEn}`;

  const composeArBackdrop = (): string | null => {
    const canvas = document.createElement('canvas');
    const videoEl = videoRef.current;
    const width = videoEl?.videoWidth || window.innerWidth || 1080;
    const height = videoEl?.videoHeight || window.innerHeight || 1920;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (cameraReady && videoEl && videoEl.readyState >= 2) {
      if (facingMode === 'user') {
        ctx.save();
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoEl, 0, 0, width, height);
        ctx.restore();
      } else {
        ctx.drawImage(videoEl, 0, 0, width, height);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#0d261a');
      grad.addColorStop(0.55, '#193b2a');
      grad.addColorStop(1, '#081710');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    return canvas.toDataURL('image/png');
  };

  const handleCaptureArPost = async () => {
    setBusySnap(true);
    try {
      const treeTransparentUrl = captureTreeCanvas();
      if (!treeTransparentUrl) {
        throw new Error('3D tree canvas not ready.');
      }
      const bgUrl = composeArBackdrop();

      const mergedUrl = await new Promise<string>((resolve) => {
        const out = document.createElement('canvas');
        const treeImg = new Image();
        treeImg.onload = () => {
          out.width = treeImg.width;
          out.height = treeImg.height;
          const ctx = out.getContext('2d');
          if (!ctx) {
            resolve(treeTransparentUrl);
            return;
          }

          const finishWithTree = () => {
            ctx.drawImage(treeImg, 0, 0, out.width, out.height);
            resolve(out.toDataURL('image/jpeg', 0.94));
          };

          if (bgUrl) {
            const bgImg = new Image();
            bgImg.onload = () => {
              // Cover crop video frame into 3D viewport aspect
              const scale = Math.max(out.width / bgImg.width, out.height / bgImg.height);
              const drawW = bgImg.width * scale;
              const drawH = bgImg.height * scale;
              ctx.drawImage(
                bgImg,
                (out.width - drawW) / 2,
                (out.height - drawH) / 2,
                drawW,
                drawH,
              );
              finishWithTree();
            };
            bgImg.onerror = finishWithTree;
            bgImg.src = bgUrl;
          } else {
            finishWithTree();
          }
        };
        treeImg.src = treeTransparentUrl;
      });

      const framed = await captureSceneJpg({
        captureCanvas: () => mergedUrl,
        dedication: dedication || entry.reflectionEn,
        includeKeepsakeFrame: true,
        dayBadgeLabel: dayLabel,
      });

      setLastCapturedUrl(framed);
      downloadJpgDataUrl(framed, `noel-together-ar-dec-${selectedDay}.jpg`);
      onToast(`Saved Dec ${selectedDay} AR photo post card!`);
    } catch {
      onToast('Could not capture AR post on this browser.');
    } finally {
      setBusySnap(false);
    }
  };

  const handleSharePost = async () => {
    if (!lastCapturedUrl) return;
    try {
      const resp = await fetch(lastCapturedUrl);
      const blob = await resp.blob();
      const file = new File([blob], `noel-ar-dec-${selectedDay}.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `Noel Together · ${dayLabel}`,
          text: `${entry.textEn} (${entry.referenceEn})`,
          files: [file],
        });
        setSharedOk(true);
        window.setTimeout(() => setSharedOk(false), 2000);
        return;
      }
      if (navigator.share) {
        await navigator.share({
          title: `Noel Together · ${dayLabel}`,
          text: `${entry.textEn} (${entry.referenceEn})`,
          url: window.location.href,
        });
        setSharedOk(true);
        window.setTimeout(() => setSharedOk(false), 2000);
      }
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleStartWebXr = async () => {
    if (xrActive && xrEndRef.current) {
      await xrEndRef.current();
      xrEndRef.current = null;
      setXrActive(false);
      setXrNotice(null);
      return;
    }
    const res = await onLaunchWebXr(overlayRef.current, () => {
      xrEndRef.current = null;
      setXrActive(false);
      setXrNotice(null);
    });
    if (res.ok) {
      xrEndRef.current = res.end ?? null;
      setXrActive(true);
      setXrNotice('WebXR Spatial AR active — look around your room to admire the tree.');
    } else {
      setXrNotice(res.error ?? 'Using live Camera WebAR overlay on this device.');
    }
  };

  const handleExitAll = async () => {
    if (xrActive && xrEndRef.current) {
      await xrEndRef.current();
      xrEndRef.current = null;
      setXrActive(false);
    }
    onExitAr();
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-x-0 top-0 bottom-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4"
      role="region"
      aria-label="WebAR and WebXR Photo Studio"
    >
      {/* Top AR Status Bar & Fallback Notice */}
      <div className="flex flex-col gap-2 items-stretch">
        <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
          <div className="bg-[#0B1F15]/90 border border-[#D4B475]/45 rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs text-[#F7F1E5] shadow-lg">
            <Star className="w-3.5 h-3.5 text-[#E5CA94] fill-[#E5CA94]" aria-hidden="true" />
            <span className="font-semibold">AR Photo Studio</span>
            <span className="text-[#CFC4B0] hidden sm:inline">· Drag &amp; pinch tree onto room</span>
          </div>

          <div className="flex items-center gap-1.5">
            {xrSupported && (
              <button
                type="button"
                onClick={handleStartWebXr}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold ${
                  xrActive
                    ? 'bg-[#D4B475] border-[#E5CA94] text-[#0B1F15]'
                    : 'bg-[#173828] border-[#D4B475]/55 text-[#E5CA94]'
                }`}
              >
                {xrActive ? 'Stop WebXR' : 'Launch WebXR'}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleFacingMode}
              className="min-h-[36px] px-2.5 rounded-xl bg-[#0B1F15]/90 border border-[#D4B475]/35 text-xs text-[#F7F1E5] inline-flex items-center gap-1.5"
              aria-label="Flip front or rear camera"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4B475]" aria-hidden="true" />
              <span className="hidden sm:inline">Flip Cam</span>
            </button>
            <button
              type="button"
              onClick={handleExitAll}
              className="min-h-[36px] px-3 rounded-xl bg-[#A61C24] hover:bg-[#C4242E] text-xs font-semibold text-[#F7F1E5] inline-flex items-center gap-1"
              aria-label="Exit AR Photo Studio"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exit AR</span>
            </button>
          </div>
        </div>

        {(cameraFallbackReason || xrNotice) && (
          <div className="self-center bg-[#0B1F15]/88 border border-[#D4B475]/35 rounded-lg px-3 py-1 text-[11px] text-[#E5CA94] text-center max-w-md pointer-events-auto shadow-md">
            {xrNotice || cameraFallbackReason}
          </div>
        )}
      </div>

      {/* Bottom Compact AR Day-Post Capture Bar */}
      <div className="pointer-events-auto self-center w-full max-w-2xl bg-[#0B1F15]/92 border border-[#D4B475]/45 rounded-2xl p-2.5 sm:p-3 shadow-2xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <label htmlFor="ar-day-select" className="text-[11px] text-[#D4B475] whitespace-nowrap">
            Post Day:
          </label>
          <select
            id="ar-day-select"
            value={selectedDay}
            onChange={(e) => onChangeDay(Number(e.target.value))}
            className="min-h-[36px] flex-1 rounded-lg bg-[#112A1E] border border-[#D4B475]/30 px-2 text-xs text-[#F7F1E5]"
          >
            {ADVENT_BIBLE_DAYS.map((d) => (
              <option key={d.id} value={d.day}>
                Dec {d.day} · {d.referenceEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleDemo}
            className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
              demoActive
                ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                : 'bg-[#112A1E] text-[#E5CA94] border-[#D4B475]/35'
            }`}
          >
            {demoActive ? 'Demo Tree' : 'Use Demo'}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCaptureArPost}
            disabled={busySnap}
            className="min-h-[38px] px-4 rounded-xl bg-[#A61C24] hover:bg-[#C4242E] text-xs font-semibold text-[#F7F1E5] inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Camera className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
            <span>{busySnap ? 'Saving…' : 'Snap Day Post'}</span>
          </button>

          {lastCapturedUrl && (
            <>
              <button
                type="button"
                onClick={() =>
                  downloadJpgDataUrl(lastCapturedUrl, `noel-ar-dec-${selectedDay}.jpg`)
                }
                className="min-h-[38px] px-2.5 rounded-xl bg-[#173828] border border-[#D4B475]/40 text-xs text-[#E5CA94] inline-flex items-center gap-1"
                aria-label="Download captured AR post again"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleSharePost}
                className="min-h-[38px] px-3 rounded-xl bg-[#173828] border border-[#D4B475]/40 text-xs text-[#F7F1E5] inline-flex items-center gap-1"
              >
                {sharedOk ? (
                  <Check className="w-3.5 h-3.5 text-[#D4B475]" aria-hidden="true" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-[#D4B475]" aria-hidden="true" />
                )}
                <span>Share</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
