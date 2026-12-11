import { Decoration, SnapshotRecord, TreeState } from '../types/christmas';
import { triggerFileDownload } from '../utils/exportImport';

export type SnapshotAspect = 'story_9_16' | 'square_1_1' | 'portrait_4_5' | 'auto';
export type CardBorderTheme = 'santa_claus' | 'gold_crimson' | 'royal_velvet' | 'winter_frost';

export interface ActiveVideoRecorder {
  mime: string;
  extension: 'mp4' | 'webm';
  stop: () => Promise<void>;
}

export function getPreferredVideoFormat(): { mime: string | null; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mime: null, ext: 'mp4' };
  }
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const matched = candidates.find((c) => {
    try {
      return MediaRecorder.isTypeSupported(c.mime);
    } catch {
      return false;
    }
  });
  return matched ?? { mime: null, ext: 'mp4' };
}

export function startCanvasVideoRecording(): ActiveVideoRecorder {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="christmas-webgl-canvas"]');
  if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported on this browser.');
  }

  const chosen = getPreferredVideoFormat();
  const stream = canvas.captureStream(60);
  const options: MediaRecorderOptions = { videoBitsPerSecond: 12_000_000 };
  if (chosen.mime) {
    options.mimeType = chosen.mime;
  }
  const recorder = new MediaRecorder(stream, options);
  const actualMime = recorder.mimeType || chosen.mime || 'video/mp4';
  const actualExt: 'mp4' | 'webm' = actualMime.includes('webm') ? 'webm' : 'mp4';

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.start(250);

  return {
    mime: actualMime,
    extension: actualExt,
    stop: () =>
      new Promise<void>((resolve) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const finalMime = recorder.mimeType || actualMime;
          const finalExt: 'mp4' | 'webm' = finalMime.includes('webm') ? 'webm' : 'mp4';
          const blob = new Blob(chunks, { type: finalMime });
          const stamp = new Date().toISOString().slice(0, 10);
          triggerFileDownload(`noel-together-${stamp}.${finalExt}`, blob, finalMime);
          resolve();
        };
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          stream.getTracks().forEach((t) => t.stop());
          resolve();
        }
      }),
  };
}

export interface SnapshotFrameLayout {
  pad: number;
  borderInset: number;
  footerHeight: number;
  outWidth: number;
  outHeight: number;
  imageX: number;
  imageY: number;
  dividerY: number;
  dedicationLine1Y: number;
  dedicationLine2Y: number;
  subtitleY: number;
  fontSize: number;
  subSize: number;
  maxTextWidth: number;
}

/**
 * Pure geometry calculator for archival snapshot framing so borders, image, dedication lines,
 * and subtitle footer never collide on either tall portrait (390px) or wide landscape captures.
 */
export function computeSnapshotFrameLayout(
  imgWidth: number,
  imgHeight: number,
  hasSecondLine: boolean,
): SnapshotFrameLayout {
  const minDim = Math.max(240, Math.min(imgWidth, imgHeight));
  const pad = Math.max(22, Math.round(minDim * 0.055));
  const borderInset = Math.round(pad * 0.36);
  const fontSize = Math.max(18, Math.round(minDim * 0.042));
  const subSize = Math.max(12, Math.round(fontSize * 0.56));
  const lineGap = Math.round(fontSize * 1.3);

  const dividerY = pad + imgHeight + Math.round(pad * 0.42);
  const dedicationLine1Y = dividerY + Math.round(fontSize * 1.05) + 12;
  const dedicationLine2Y = dedicationLine1Y + lineGap;
  const lastTextY = hasSecondLine ? dedicationLine2Y : dedicationLine1Y;
  const subtitleY = lastTextY + Math.round(fontSize * 0.95) + 14;
  const outHeight = subtitleY + Math.round(subSize * 0.8) + borderInset + Math.round(pad * 0.55);
  const footerHeight = outHeight - (pad + imgHeight);
  const outWidth = imgWidth + pad * 2;

  return {
    pad,
    borderInset,
    footerHeight,
    outWidth,
    outHeight,
    imageX: pad,
    imageY: pad,
    dividerY,
    dedicationLine1Y,
    dedicationLine2Y,
    subtitleY,
    fontSize,
    subSize,
    maxTextWidth: Math.max(180, imgWidth - pad * 0.6),
  };
}

export function wrapDedicationLines(text: string, maxCharsPerLine = 38): [string, string | null] {
  const clean = text.trim().slice(0, 96);
  if (clean.length <= maxCharsPerLine) {
    return [clean, null];
  }
  const slice = clean.slice(0, maxCharsPerLine + 4);
  const splitIdx = slice.lastIndexOf(' ');
  const cut = splitIdx > Math.floor(maxCharsPerLine * 0.45) ? splitIdx : maxCharsPerLine;
  return [clean.slice(0, cut).trim(), clean.slice(cut).trim()];
}

export async function captureSceneJpg(params: {
  captureCanvas: () => string | null;
  dedication?: string;
  includeKeepsakeFrame?: boolean;
  dayBadgeLabel?: string;
  aspect?: SnapshotAspect;
  borderTheme?: CardBorderTheme;
}): Promise<string> {
  const rawDataUrl = params.captureCanvas();
  if (!rawDataUrl) {
    throw new Error('3D scene canvas is not ready yet.');
  }

  const aspect = params.aspect ?? 'auto';
  const borderTheme = params.borderTheme ?? 'gold_crimson';
  const includeFrame = Boolean(params.includeKeepsakeFrame);

  if (!includeFrame && !params.dayBadgeLabel && aspect === 'auto') {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (!includeFrame) {
        const cropBox =
          aspect === 'story_9_16'
            ? { w: 1080, h: 1920 }
            : aspect === 'square_1_1'
              ? { w: 1440, h: 1440 }
              : aspect === 'portrait_4_5'
                ? { w: 1200, h: 1500 }
                : { w: img.width, h: img.height };

        const out = document.createElement('canvas');
        out.width = cropBox.w;
        out.height = cropBox.h;
        const ctx = out.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const srcRatio = img.width / img.height;
        const dstRatio = cropBox.w / cropBox.h;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = Math.round(img.height * dstRatio);
          sx = Math.round((img.width - sw) / 2);
        } else if (srcRatio < dstRatio) {
          sh = Math.round(img.width / dstRatio);
          sy = Math.round((img.height - sh) / 2);
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cropBox.w, cropBox.h);

        if (params.dayBadgeLabel) {
          const badgePadX = 14;
          ctx.font = `600 16px "Plus Jakarta Sans", sans-serif`;
          const textW = ctx.measureText(params.dayBadgeLabel).width;
          const bx = 20;
          const by = 20;
          const bw = textW + badgePadX * 2;
          const bh = 34;
          ctx.fillStyle = 'rgba(11, 31, 21, 0.84)';
          ctx.strokeStyle = 'rgba(212, 180, 117, 0.72)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#E5CA94';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(params.dayBadgeLabel, bx + badgePadX, by + bh / 2);
        }

        resolve(out.toDataURL('image/jpeg', 0.97));
        return;
      }

      const dedicationText = (params.dedication ?? '').trim() || 'Peace, joy, and light under the evergreen.';
      const targetBox =
        aspect === 'story_9_16'
          ? { w: 1080, h: 1680 }
          : aspect === 'square_1_1'
            ? { w: 1440, h: 1180 }
            : aspect === 'portrait_4_5'
              ? { w: 1200, h: 1260 }
              : { w: img.width, h: img.height };

      const approxCharsPerLine = Math.max(24, Math.floor(targetBox.w / 16));
      const [line1, line2] = wrapDedicationLines(dedicationText, approxCharsPerLine);
      const layout = computeSnapshotFrameLayout(targetBox.w, targetBox.h, Boolean(line2));

      const out = document.createElement('canvas');
      out.width = layout.outWidth;
      out.height = layout.outHeight;

      const ctx = out.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Greeting Card Background + Subtle Holiday Pattern
      const pal =
        borderTheme === 'santa_claus'
          ? { bg1: '#9e131b', bg2: '#4d060a', border: '#f7f1e5', accent: '#e5ca94', dot: 'rgba(247,241,229,0.16)' }
          : borderTheme === 'royal_velvet'
            ? { bg1: '#23080e', bg2: '#110407', border: '#e5ca94', accent: '#a61c24', dot: 'rgba(229,202,148,0.08)' }
            : borderTheme === 'winter_frost'
              ? { bg1: '#102530', bg2: '#07131a', border: '#c7dce8', accent: '#7fb4d4', dot: 'rgba(235,245,255,0.09)' }
              : { bg1: '#0f291c', bg2: '#07150e', border: '#d4b475', accent: '#a61c24', dot: 'rgba(212,180,117,0.08)' };

      const bgGrad = ctx.createLinearGradient(0, 0, 0, layout.outHeight);
      bgGrad.addColorStop(0, pal.bg1);
      bgGrad.addColorStop(1, pal.bg2);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, layout.outWidth, layout.outHeight);

      // Subtle diagonal greeting card pattern
      ctx.fillStyle = pal.dot;
      for (let py = 18; py < layout.outHeight; py += 36) {
        for (let px = (py % 72 === 18 ? 18 : 36); px < layout.outWidth; px += 36) {
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Center-crop 3D scene cleanly into targetBox
      const srcRatio = img.width / img.height;
      const dstRatio = targetBox.w / targetBox.h;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (srcRatio > dstRatio) {
        sw = Math.round(img.height * dstRatio);
        sx = Math.round((img.width - sw) / 2);
      } else if (srcRatio < dstRatio) {
        sh = Math.round(img.width / dstRatio);
        sy = Math.round((img.height - sh) / 2);
      }
      ctx.drawImage(img, sx, sy, sw, sh, layout.imageX, layout.imageY, targetBox.w, targetBox.h);

      // Optional day badge stamped gently at top-left of image
      if (params.dayBadgeLabel) {
        const badgePadX = 14;
        ctx.font = `600 ${Math.max(13, Math.round(layout.subSize * 0.95))}px "Plus Jakarta Sans", sans-serif`;
        const textW = ctx.measureText(params.dayBadgeLabel).width;
        const bx = layout.imageX + 16;
        const by = layout.imageY + 16;
        const bw = textW + badgePadX * 2;
        const bh = 32;
        ctx.fillStyle = 'rgba(11, 31, 21, 0.84)';
        ctx.strokeStyle = 'rgba(212, 180, 117, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E5CA94';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(params.dayBadgeLabel, bx + badgePadX, by + bh / 2);
      }

      // Outer double filigree greeting card border + corner star accents
      const outerStroke =
        borderTheme === 'santa_claus'
          ? '#f7f1e5'
          : borderTheme === 'royal_velvet'
            ? '#e5ca94'
            : borderTheme === 'winter_frost'
              ? '#c7dce8'
              : 'rgba(212, 180, 117, 0.72)';
      const innerStroke =
        borderTheme === 'santa_claus'
          ? '#e5ca94'
          : borderTheme === 'royal_velvet'
            ? '#a61c24'
            : borderTheme === 'winter_frost'
              ? '#7fb4d4'
              : 'rgba(166, 28, 36, 0.85)';

      ctx.strokeStyle = outerStroke;
      ctx.lineWidth = Math.max(2.5, Math.round(layout.pad * 0.07));
      ctx.strokeRect(
        layout.borderInset,
        layout.borderInset,
        layout.outWidth - layout.borderInset * 2,
        layout.outHeight - layout.borderInset * 2,
      );
      ctx.strokeStyle = innerStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        layout.borderInset + 7,
        layout.borderInset + 7,
        layout.outWidth - (layout.borderInset + 7) * 2,
        layout.outHeight - (layout.borderInset + 7) * 2,
      );

      // Subtle hairline separating artwork from dedication text mat
      ctx.strokeStyle = outerStroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.imageX, layout.dividerY);
      ctx.lineTo(layout.imageX + targetBox.w, layout.dividerY);
      ctx.stroke();

      // Dedication lines
      ctx.fillStyle = '#F7F1E5';
      ctx.font = `italic 500 ${layout.fontSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(line1, layout.outWidth / 2, layout.dedicationLine1Y, layout.maxTextWidth);
      if (line2) {
        ctx.fillText(line2, layout.outWidth / 2, layout.dedicationLine2Y, layout.maxTextWidth);
      }

      // Footer subtitle cleanly above bottom border
      ctx.fillStyle = '#D4B475';
      ctx.font = `500 ${layout.subSize}px "Plus Jakarta Sans", sans-serif`;
      const dateStr = new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date());
      const subText = params.dayBadgeLabel
        ? `Noel Together · ${params.dayBadgeLabel} · ${dateStr}`
        : `Noel Together · ${dateStr}`;
      ctx.fillText(subText, layout.outWidth / 2, layout.subtitleY, layout.maxTextWidth);

      resolve(out.toDataURL('image/jpeg', 0.97));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function createSnapshotRecord(params: {
  title: string;
  dedication: string;
  imageDataUrl: string;
  decorations: Decoration[];
  tree: TreeState;
  authorName: string;
}): SnapshotRecord {
  return {
    id: `snap_${crypto.randomUUID()}`,
    title: params.title.trim() || 'Christmas Tree Keepsake',
    dedication: params.dedication.trim(),
    createdAt: Date.now(),
    imageDataUrl: params.imageDataUrl,
    decorationsSnapshot: JSON.parse(JSON.stringify(params.decorations)) as Decoration[],
    treeSnapshot: JSON.parse(JSON.stringify(params.tree)) as TreeState,
    authorName: params.authorName,
  };
}

export function downloadJpgDataUrl(dataUrl: string, filename = 'christmas-tree-keepsake.jpg'): void {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1] ?? '');
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  triggerFileDownload(filename, new Blob([arr], { type: mime }), mime);
}
