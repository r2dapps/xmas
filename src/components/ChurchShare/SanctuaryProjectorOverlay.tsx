import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Church, X } from 'lucide-react';
import { ADVENT_BIBLE_DAYS, getAdventDayForDate } from '../../data/bibleVerses';
import { ChurchShareConfig } from '../../types/christmas';
import { buildChurchShareUrl } from '../../utils/churchSharing';

interface SanctuaryProjectorOverlayProps {
  churchConfig: ChurchShareConfig;
  onExit: () => void;
}

export const SanctuaryProjectorOverlay: React.FC<SanctuaryProjectorOverlayProps> = ({
  churchConfig,
  onExit,
}) => {
  const dayIndex = getAdventDayForDate();
  const verse = ADVENT_BIBLE_DAYS[dayIndex - 1] ?? ADVENT_BIBLE_DAYS[23];
  const showEn = churchConfig.language === 'en' || churchConfig.language === 'bilingual';
  const showTe = churchConfig.language === 'te' || churchConfig.language === 'bilingual';
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = buildChurchShareUrl(
      `${window.location.origin}${window.location.pathname}`,
      churchConfig,
    );
    QRCode.toDataURL(url, {
      width: 140,
      margin: 1,
      color: { dark: '#0B1F15', light: '#F7F1E5' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [churchConfig]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-8">
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto inline-flex items-center gap-3 rounded-xl bg-[#0B1F15]/85 border border-[#D4B475]/35 px-4 py-2.5 text-[#F7F1E5] shadow-xl">
          <Church className="w-5 h-5 text-[#E5CA94] shrink-0" aria-hidden="true" />
          <div>
            <div className="font-display text-lg font-semibold leading-tight">
              {churchConfig.churchName || 'Christmas Eve Sanctuary'}
            </div>
            <div className="text-[11px] text-[#CFC4B0]">{churchConfig.greeting}</div>
            {(churchConfig.serviceTime || churchConfig.pastorMessage) && (
              <div className="text-[11px] text-[#E5CA94] mt-0.5">
                {[churchConfig.serviceTime, churchConfig.pastorMessage].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          {qrUrl && (
            <div className="pointer-events-auto hidden sm:flex flex-col items-center rounded-xl bg-[#0B1F15]/88 border border-[#D4B475]/35 p-2 shadow-xl">
              <img src={qrUrl} alt="Scan to join Sanctuary tree" className="w-20 h-20 rounded-md" />
              <span className="text-[9px] text-[#E5CA94] mt-1 font-medium">Scan to Join</span>
            </div>
          )}
          <button
            type="button"
            onClick={onExit}
            className="pointer-events-auto min-h-[40px] px-3.5 rounded-xl bg-[#0B1F15]/85 border border-[#D4B475]/35 text-xs font-medium text-[#E5CA94] hover:text-[#F7F1E5] inline-flex items-center gap-1.5 shadow-xl"
            aria-label="Exit Sanctuary Projector View"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Exit Sanctuary</span>
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl w-full rounded-2xl bg-[#0B1F15]/85 border border-[#D4B475]/35 px-5 py-4 text-center shadow-2xl space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-[#D4B475]">
          Dec {verse.day} · {verse.stageTitleEn.split('·')[1]?.trim() || 'Advent Light'}
        </div>
        {showEn && (
          <p className="font-display italic text-base sm:text-xl text-[#F7F1E5] leading-snug">
            “{verse.textEn}” <span className="text-xs not-italic text-[#E5CA94]">— {verse.referenceEn}</span>
          </p>
        )}
        {showTe && (
          <p className="font-telugu text-sm sm:text-base text-[#F7F1E5]/95 leading-snug">
            “{verse.textTe}” <span className="text-xs text-[#E5CA94]">— {verse.referenceTe}</span>
          </p>
        )}
        {churchConfig.prayerRequests && churchConfig.prayerRequests.length > 0 && (
          <div className="pt-2 border-t border-[#D4B475]/20 text-[11px] text-[#E5CA94]">
            Congregation Prayer Focus: {churchConfig.prayerRequests.join(' · ')}
          </div>
        )}
      </div>
    </div>
  );
};
