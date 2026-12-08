import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Church, Copy, Download, Monitor, X } from 'lucide-react';
import { ChurchShareConfig } from '../../types/christmas';
import { buildChurchShareUrl } from '../../utils/churchSharing';

interface ChurchShareModalProps {
  isOpen: boolean;
  initialConfig: ChurchShareConfig;
  onSaveConfig: (config: ChurchShareConfig) => void;
  onEnterSanctuaryView: (config: ChurchShareConfig) => void;
  onClose: () => void;
}

export const ChurchShareModal: React.FC<ChurchShareModalProps> = ({
  isOpen,
  initialConfig,
  onSaveConfig,
  onEnterSanctuaryView,
  onClose,
}) => {
  const [config, setConfig] = useState<ChurchShareConfig>(initialConfig);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setConfig(initialConfig);
  }, [initialConfig]);

  const baseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const shareUrl = buildChurchShareUrl(baseUrl, config);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0B1F15',
        light: '#F7F1E5',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    onSaveConfig(config);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadPoster = () => {
    if (!qrDataUrl) return;
    onSaveConfig(config);
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Forest Green background + Santa Crimson & Gold Christmas Poster Frame
    ctx.fillStyle = '#0B1F15';
    ctx.fillRect(0, 0, 720, 920);
    ctx.strokeStyle = '#A61C24';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 680, 880);
    ctx.strokeStyle = '#D4B475';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 648, 848);

    ctx.fillStyle = '#E5CA94';
    ctx.font = '600 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.churchName.trim() || 'Christmas Sanctuary', 360, 112);

    ctx.fillStyle = '#F7F1E5';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(config.greeting.trim() || 'Glory to God in the highest', 360, 158);

    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#F7F1E5';
      ctx.fillRect(190, 215, 340, 340);
      ctx.drawImage(img, 205, 230, 310, 310);

      ctx.fillStyle = '#CFC4B0';
      ctx.font = '500 20px sans-serif';
      ctx.fillText('Scan to join our Christmas Tree & Advent Star Journey', 360, 620);
      ctx.fillStyle = '#D4B475';
      ctx.font = '500 18px sans-serif';
      ctx.fillText('English & తెలుగు · Dec 1 – Dec 25 · No account needed', 360, 660);

      const link = document.createElement('a');
      link.download = `${(config.churchName || 'church-christmas').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = qrDataUrl;
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="church-share-title"
    >
      <div className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 text-[#F7F1E5] shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D4B475]/20">
          <div className="flex items-center gap-2.5">
            <Church className="w-5 h-5 text-[#E5CA94]" aria-hidden="true" />
            <h2 id="church-share-title" className="font-display text-2xl font-semibold">
              Church &amp; Fellowship Share
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            aria-label="Close church share modal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          <div className="sm:col-span-7 space-y-3">
            <div>
              <label htmlFor="church-name-input" className="block text-[11px] font-medium text-[#D4B475] mb-1">
                Church or Fellowship Name
              </label>
              <input
                id="church-name-input"
                type="text"
                maxLength={64}
                value={config.churchName}
                onChange={(e) => setConfig({ ...config, churchName: e.target.value })}
                placeholder="e.g. Our Christmas Fellowship"
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
              />
            </div>

            <div>
              <label htmlFor="church-greeting-input" className="block text-[11px] font-medium text-[#D4B475] mb-1">
                Christmas Eve Verse / Greeting
              </label>
              <input
                id="church-greeting-input"
                type="text"
                maxLength={110}
                value={config.greeting}
                onChange={(e) => setConfig({ ...config, greeting: e.target.value })}
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label htmlFor="church-service-time" className="block text-[11px] font-medium text-[#D4B475] mb-1">
                  Service / Candlelight Time
                </label>
                <input
                  id="church-service-time"
                  type="text"
                  maxLength={60}
                  value={config.serviceTime ?? ''}
                  onChange={(e) => setConfig({ ...config, serviceTime: e.target.value })}
                  placeholder="e.g. Dec 24 · 7:00 PM"
                  className="w-full min-h-[38px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
                />
              </div>
              <div>
                <label htmlFor="church-pastor-msg" className="block text-[11px] font-medium text-[#D4B475] mb-1">
                  Pastor / Fellowship Note
                </label>
                <input
                  id="church-pastor-msg"
                  type="text"
                  maxLength={100}
                  value={config.pastorMessage ?? ''}
                  onChange={(e) => setConfig({ ...config, pastorMessage: e.target.value })}
                  placeholder="e.g. Welcome home this Christmas"
                  className="w-full min-h-[38px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="church-prayers-input" className="block text-[11px] font-medium text-[#D4B475] mb-1">
                Congregation Prayer Focus (comma-separated for Sanctuary view)
              </label>
              <input
                id="church-prayers-input"
                type="text"
                maxLength={180}
                value={(config.prayerRequests ?? []).join(', ')}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    prayerRequests: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="e.g. Peace for families, Healing, Missions & Outreach"
                className="w-full min-h-[38px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5]"
              />
            </div>

            <div>
              <span className="block text-[11px] font-medium text-[#D4B475] mb-1">Language</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'bilingual', label: 'EN + తెలుగు' },
                    { id: 'en', label: 'English' },
                    { id: 'te', label: 'తెలుగు' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConfig({ ...config, language: opt.id })}
                    className={`min-h-[36px] rounded-lg border text-xs font-medium transition-colors ${
                      config.language === opt.id
                        ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                        : 'bg-[#0B1F15]/60 text-[#CFC4B0] border-[#D4B475]/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <label className="min-h-[36px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/25 px-3 flex items-center gap-2 text-xs text-[#CFC4B0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.christmasEveVigil}
                  onChange={(e) => setConfig({ ...config, christmasEveVigil: e.target.checked })}
                  className="accent-[#A61C24] w-4 h-4"
                />
                <span>Christmas Eve Lights</span>
              </label>

              <label className="min-h-[36px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/25 px-3 flex items-center gap-2 text-xs text-[#CFC4B0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.preDecorated}
                  onChange={(e) => setConfig({ ...config, preDecorated: e.target.checked })}
                  className="accent-[#A61C24] w-4 h-4"
                />
                <span>Pre-decorate Tree</span>
              </label>
            </div>
          </div>

          {/* Live Scannable QR Preview */}
          <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-xl bg-[#0B1F15]/80 border border-[#D4B475]/25 p-3.5 gap-2">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code for church Christmas tree"
                className="w-40 h-40 rounded-lg bg-[#F7F1E5] p-1.5"
              />
            ) : (
              <div className="w-40 h-40 rounded-lg bg-[#112A1E] flex items-center justify-center text-xs text-[#CFC4B0]">
                Generating QR…
              </div>
            )}
            <span className="text-[11px] text-[#CFC4B0] text-center">
              Guests scan QR &amp; enter without PIN
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#D4B475]/15">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[42px] rounded-xl border border-[#D4B475]/45 bg-[#173828] text-[#F7F1E5] text-xs font-semibold flex items-center justify-center gap-1.5 hover:border-[#D4B475]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                <span>Copy Church Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPoster}
            className="min-h-[42px] rounded-xl border border-[#D4B475]/45 bg-[#112A1E] text-[#E5CA94] text-xs font-semibold flex items-center justify-center gap-1.5 hover:border-[#D4B475]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>QR Poster PNG</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveConfig(config);
              onEnterSanctuaryView(config);
              onClose();
            }}
            className="min-h-[42px] rounded-xl bg-[#A61C24] hover:bg-[#C4242E] text-[#F7F1E5] text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Monitor className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
            <span>Sanctuary Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
};
