import React, { useState } from 'react';
import { Crosshair, Star, X } from 'lucide-react';
import { AppMode, GiftSize, OrnamentColorVariant, OrnamentType } from '../../types/christmas';
import { isGroundPlacementType, ORNAMENT_CATALOG } from '../../services/decorationService';
import { getTodayIsoDate } from '../../utils/dateFormatting';
import { OrnamentIcon } from './OrnamentIcon';

interface DecorationCollectionProps {
  isOpen: boolean;
  mode: AppMode;
  creditsRemaining: number;
  maxCredits: number;
  countdownText: string;
  nextRefreshFormatted: string;
  displayTimezone: string;
  onClose: () => void;
  onPlaceNaturally: (payload: {
    type: OrnamentType;
    colorVariant: OrnamentColorVariant;
    giftSize: GiftSize;
    message: string;
    memoryDate: string;
    isPrivateWish: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onStartSurfacePlacement: (payload: {
    type: OrnamentType;
    colorVariant: OrnamentColorVariant;
    giftSize: GiftSize;
    message: string;
    memoryDate: string;
    isPrivateWish: boolean;
  }) => void;
}

const FINISH_COLORS: { id: OrnamentColorVariant; label: string; swatch: string }[] = [
  { id: 'gold', label: 'Gold', swatch: '#D4B475' },
  { id: 'crimson', label: 'Santa Red', swatch: '#B41F2A' },
  { id: 'silver', label: 'Silver', swatch: '#D5DCE2' },
  { id: 'ivory', label: 'Ivory', swatch: '#F7F1E5' },
  { id: 'forest', label: 'Forest', swatch: '#18442E' },
];

const SIZE_OPTIONS: { id: GiftSize; label: string }[] = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

export const DecorationCollection: React.FC<DecorationCollectionProps> = ({
  isOpen,
  mode,
  creditsRemaining,
  maxCredits,
  countdownText,
  nextRefreshFormatted,
  displayTimezone,
  onClose,
  onPlaceNaturally,
  onStartSurfacePlacement,
}) => {
  const [selectedType, setSelectedType] = useState<OrnamentType>('poinsettia');
  const [hoveredType, setHoveredType] = useState<OrnamentType | null>(null);
  const [colorVariant, setColorVariant] = useState<OrnamentColorVariant>('crimson');
  const [giftSize, setGiftSize] = useState<GiftSize>('medium');
  const [message, setMessage] = useState('');
  const [memoryDate, setMemoryDate] = useState(() => getTodayIsoDate(displayTimezone));
  const [isPrivateWish, setIsPrivateWish] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const noCredits = mode === 'together' && creditsRemaining <= 0;
  const isGround = isGroundPlacementType(selectedType);
  const previewItem =
    ORNAMENT_CATALOG.find((item) => item.type === (hoveredType ?? selectedType)) ??
    ORNAMENT_CATALOG[0];

  const handlePlaceAuto = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await onPlaceNaturally({
        type: selectedType,
        colorVariant,
        giftSize,
        message,
        memoryDate,
        isPrivateWish,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not place ornament.');
      } else {
        setMessage('');
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTapBranch = () => {
    if (noCredits) {
      setError(`Next credit in ${countdownText} (${nextRefreshFormatted}).`);
      return;
    }
    setError(null);
    onStartSurfacePlacement({
      type: selectedType,
      colorVariant,
      giftSize,
      message,
      memoryDate,
      isPrivateWish,
    });
    setMessage('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ornament-drawer-title"
    >
      <div className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/35 rounded-t-3xl sm:rounded-2xl p-5 text-[#F7F1E5] shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#D4B475]/20">
          <div>
            <h2 id="ornament-drawer-title" className="font-display text-2xl font-semibold">
              Decorations
            </h2>
            {mode === 'together' && (
              <p className="text-xs text-[#E5CA94] mt-0.5 tabular-nums">
                {creditsRemaining}/{maxCredits} left · {countdownText}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5] hover:bg-[#173828]"
            aria-label="Close ornament drawer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          {/* Icon-only ornament selector grid with rich tooltips */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2" role="listbox" aria-label="Choose ornament">
            {ORNAMENT_CATALOG.map((item) => {
              const selected = selectedType === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  aria-label={`${item.label} — ${item.description}`}
                  title={`${item.label} — ${item.description}`}
                  onMouseEnter={() => setHoveredType(item.type)}
                  onMouseLeave={() => setHoveredType(null)}
                  onFocus={() => setHoveredType(item.type)}
                  onBlur={() => setHoveredType(null)}
                  onClick={() => {
                    setSelectedType(item.type);
                    if (item.type === 'silver_ball') setColorVariant('silver');
                    else if (
                      item.type === 'gift_card' ||
                      item.type === 'ribbon_bow' ||
                      item.type === 'poinsettia'
                    ) {
                      setColorVariant('crimson');
                    }
                  }}
                  className={`min-h-[54px] rounded-xl p-2 border flex items-center justify-center transition-colors ${
                    selected
                      ? 'bg-[#A61C24]/35 border-[#D4B475] shadow-md'
                      : 'bg-[#0B1F15]/60 border-[#D4B475]/20 hover:border-[#D4B475]/55 hover:bg-[#173828]/70'
                  }`}
                >
                  <OrnamentIcon type={item.type} className="w-8 h-8" />
                </button>
              );
            })}
          </div>

          {/* Live Rich Tooltip / Selected Ornament Info */}
          <div
            role="status"
            className="rounded-lg bg-[#0B1F15]/80 border border-[#D4B475]/25 px-3 py-2 flex items-center justify-between gap-2 text-xs"
          >
            <span className="font-semibold text-[#E5CA94]">{previewItem.label}</span>
            <span className="text-[#CFC4B0] truncate">{previewItem.description}</span>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-[#D4B475] mb-1.5">Finish</span>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {FINISH_COLORS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setColorVariant(f.id)}
                  className={`min-h-[38px] rounded-lg px-2 py-1 border flex items-center justify-center gap-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    colorVariant === f.id
                      ? 'bg-[#173828] border-[#D4B475] text-[#F7F1E5]'
                      : 'bg-[#0B1F15]/50 border-[#D4B475]/20 text-[#CFC4B0]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                    style={{ backgroundColor: f.swatch }}
                    aria-hidden="true"
                  />
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <span className="block text-[11px] font-medium text-[#D4B475] mb-1.5">
                {isGround ? 'Gift / Card Size' : 'Size'}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {SIZE_OPTIONS.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setGiftSize(sz.id)}
                    className={`min-h-[38px] rounded-lg border text-xs font-medium transition-colors ${
                      giftSize === sz.id
                        ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                        : 'bg-[#0B1F15]/50 border-[#D4B475]/20 text-[#CFC4B0]'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="ornament-date" className="block text-[11px] font-medium text-[#D4B475] mb-1.5">
                Date
              </label>
              <input
                id="ornament-date"
                type="date"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                className="w-full min-h-[38px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5] focus:outline-none focus:border-[#D4B475]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              id="ornament-message"
              type="text"
              maxLength={220}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isGround ? 'Gift card blessing or love note…' : 'Prayer or love note…'}
              className="flex-1 min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-xs text-[#F7F1E5] placeholder:text-[#CFC4B0]/50 focus:outline-none focus:border-[#D4B475]"
            />
            <label className="min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/25 px-3 flex items-center gap-2 text-xs text-[#CFC4B0] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isPrivateWish}
                onChange={(e) => setIsPrivateWish(e.target.checked)}
                className="accent-[#A61C24] w-4 h-4"
              />
              <span>Wish</span>
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#E5CA94] bg-[#0B1F15] border border-[#D4B475]/40 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleTapBranch}
              disabled={noCredits}
              className="min-h-[44px] rounded-xl border border-[#D4B475]/50 bg-[#173828] text-[#F7F1E5] text-xs font-semibold flex items-center justify-center gap-2 hover:border-[#D4B475] disabled:opacity-45 transition-colors px-4"
            >
              <Crosshair className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span>{isGround ? 'Tap Floor to Place' : 'Tap Branch Tip'}</span>
            </button>

            <button
              type="button"
              onClick={handlePlaceAuto}
              disabled={busy || noCredits}
              className="min-h-[44px] rounded-xl bg-[#A61C24] text-[#F7F1E5] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#C4242E] disabled:opacity-45 transition-colors px-4"
            >
              <Star className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
              <span>{busy ? 'Placing…' : isGround ? 'Place Under Tree' : 'Hang on Branch Tip'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
