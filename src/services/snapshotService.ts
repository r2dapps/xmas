import { Decoration, SnapshotRecord, TreeState } from '../types/christmas';
import { triggerFileDownload } from '../utils/exportImport';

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
}): Promise<string> {
  const rawDataUrl = params.captureCanvas();
  if (!rawDataUrl) {
    throw new Error('3D scene canvas is not ready yet.');
  }

  if (!params.includeKeepsakeFrame && !params.dayBadgeLabel) {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const dedicationText = (params.dedication ?? '').trim() || 'Peace, joy, and light under the evergreen.';
      const approxCharsPerLine = Math.max(24, Math.floor(img.width / 16));
      const [line1, line2] = wrapDedicationLines(dedicationText, approxCharsPerLine);
      const layout = computeSnapshotFrameLayout(img.width, img.height, Boolean(line2));

      const out = document.createElement('canvas');
      out.width = layout.outWidth;
      out.height = layout.outHeight;

      const ctx = out.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }

      // Forest green archival mat background
      ctx.fillStyle = '#0B1F15';
      ctx.fillRect(0, 0, layout.outWidth, layout.outHeight);

      // Draw crisp captured 3D image cleanly inside pad
      ctx.drawImage(img, layout.imageX, layout.imageY);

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

      // Outer gold archival border inset cleanly around image + footer (never touches text)
      ctx.strokeStyle = 'rgba(212, 180, 117, 0.55)';
      ctx.lineWidth = Math.max(2, Math.round(layout.pad * 0.06));
      ctx.strokeRect(
        layout.borderInset,
        layout.borderInset,
        layout.outWidth - layout.borderInset * 2,
        layout.outHeight - layout.borderInset * 2,
      );

      // Subtle hairline separating artwork from dedication text mat
      ctx.strokeStyle = 'rgba(212, 180, 117, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.imageX, layout.dividerY);
      ctx.lineTo(layout.imageX + img.width, layout.dividerY);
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

      resolve(out.toDataURL('image/jpeg', 0.93));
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
