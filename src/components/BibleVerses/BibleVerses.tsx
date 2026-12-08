import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Star, Volume2, X } from 'lucide-react';
import { ADVENT_BIBLE_DAYS, getAdventDayForDate } from '../../data/bibleVerses';
import { audioService } from '../../services/audioService';
import { VerseLanguage } from '../../types/christmas';

interface BibleVersesProps {
  isOpen: boolean;
  language: VerseLanguage;
  christmasEveLit: boolean;
  initialTab?: 'verse' | 'map';
  onChangeLanguage: (lang: VerseLanguage) => void;
  onActivateChristmasEveVigil: () => void;
  onClose: () => void;
}

export const BibleVerses: React.FC<BibleVersesProps> = ({
  isOpen,
  language,
  christmasEveLit,
  onChangeLanguage,
  onActivateChristmasEveVigil,
  onClose,
}) => {
  const [selectedDay, setSelectedDay] = useState<number>(() => getAdventDayForDate());
  const [bilingualView, setBilingualView] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedDay(getAdventDayForDate());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const entry = ADVENT_BIBLE_DAYS[selectedDay - 1] ?? ADVENT_BIBLE_DAYS[0];
  const prev = () => setSelectedDay((d) => (d <= 1 ? 25 : d - 1));
  const next = () => setSelectedDay((d) => (d >= 25 ? 1 : d + 1));

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bible-verse-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 text-[#F7F1E5] shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D4B475]/20">
          <div className="flex items-center gap-2.5">
            <Star className="w-5 h-5 text-[#E5CA94]" aria-hidden="true" />
            <h2 id="bible-verse-title" className="font-display text-2xl font-semibold">
              Bethlehem Star Advent
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex rounded-lg border border-[#D4B475]/30 p-0.5 bg-[#0B1F15]">
              <button
                type="button"
                onClick={() => {
                  setBilingualView(false);
                  onChangeLanguage('en');
                }}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                  !bilingualView && language === 'en'
                    ? 'bg-[#D4B475] text-[#0B1F15] font-semibold'
                    : 'text-[#CFC4B0]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  setBilingualView(false);
                  onChangeLanguage('te');
                }}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                  !bilingualView && language === 'te'
                    ? 'bg-[#D4B475] text-[#0B1F15] font-semibold'
                    : 'text-[#CFC4B0]'
                }`}
              >
                తెలుగు
              </button>
              <button
                type="button"
                onClick={() => setBilingualView(true)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                  bilingualView ? 'bg-[#A61C24] text-[#F7F1E5] font-semibold' : 'text-[#CFC4B0]'
                }`}
              >
                EN + తెలుగు
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
              aria-label="Close scripture card"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Devotional Purpose: Why We Celebrate Christmas */}
        <div className="rounded-xl bg-gradient-to-r from-[#173828] to-[#112A1E] border border-[#D4B475]/35 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#E5CA94]">
              Why We Celebrate Christmas — The Gift of Immanuel
            </p>
            <button
              type="button"
              onClick={() => audioService.previewCarolForDay(selectedDay)}
              className="px-2.5 py-1 rounded-lg bg-[#0B1F15]/80 border border-[#D4B475]/40 text-[11px] text-[#E5CA94] inline-flex items-center gap-1 shrink-0"
            >
              <Volume2 className="w-3 h-3" aria-hidden="true" />
              <span>Day {selectedDay} Chime</span>
            </button>
          </div>
          {language === 'te' && !bilingualView ? (
            <p className="font-telugu text-xs leading-relaxed text-[#F7F1E5]/90">
              క్రిస్మస్ కేవలం దీపాలు, బహుమతుల పండుగ కాదు — మనతో నివసించడానికి దేవుడు పంపిన రక్షకుడైన యేసు క్రీస్తు జన్మదినం (లూకా 2:11, యోహాను 3:16). ఈ 25 రోజుల ప్రయాణం ద్వారా ప్రవచనం నుండి పశువుల తొట్టి వరకు దేవుని ప్రేమను కలిసి ధ్యానిద్దాం.
            </p>
          ) : (
            <p className="text-xs leading-relaxed text-[#F7F1E5]/90">
              Christmas is more than lights and gifts — it celebrates the birth of Jesus Christ, God&apos;s greatest gift of love sent to dwell with us as Immanuel (Luke 2:11, John 3:16). Walk each day from Prophecy to the Manger together.
            </p>
          )}
        </div>

        {/* 25-Day Star Trail (Dec 1 – Dec 25) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#D4B475]">
            <span>Dec 1 – Dec 25 · Star Journey to Bethlehem</span>
            <span className="tabular-nums text-[#E5CA94]">Dec {entry.day}</span>
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-13 gap-1">
            {ADVENT_BIBLE_DAYS.map((d) => {
              const active = d.day === selectedDay;
              const isEveOrDay = d.day === 24 || d.day === 25;
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  title={d.stageTitleEn}
                  aria-label={`December ${d.day}`}
                  className={`min-h-[30px] rounded-md text-[11px] font-medium tabular-nums border transition-colors ${
                    active
                      ? 'bg-[#A61C24] border-[#E5CA94] text-[#F7F1E5]'
                      : isEveOrDay
                        ? 'bg-[#D4B475]/20 border-[#D4B475]/60 text-[#E5CA94] hover:border-[#D4B475]'
                        : 'bg-[#0B1F15]/60 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                  }`}
                >
                  {d.day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Scripture & Reflection */}
        <div className="rounded-xl bg-[#0B1F15]/75 border border-[#D4B475]/25 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#E5CA94]">
              {language === 'te' && !bilingualView ? entry.stageTitleTe : entry.stageTitleEn}
            </span>
            {entry.day >= 24 && (
              <button
                type="button"
                onClick={onActivateChristmasEveVigil}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  christmasEveLit
                    ? 'bg-[#D4B475] text-[#0B1F15]'
                    : 'bg-[#A61C24] hover:bg-[#C4242E] text-[#F7F1E5]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{christmasEveLit ? 'Candlelight Active' : 'Light Christmas Eve'}</span>
              </button>
            )}
          </div>

          {(bilingualView || language === 'en') && (
            <blockquote className="space-y-1.5">
              <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[#F7F1E5]">
                “{entry.textEn}”
              </p>
              <footer className="text-xs font-medium text-[#D4B475]">— {entry.referenceEn}</footer>
              <p className="text-xs text-[#CFC4B0] pt-1">{entry.reflectionEn}</p>
            </blockquote>
          )}

          {bilingualView && <div className="border-t border-[#D4B475]/15" />}

          {(bilingualView || language === 'te') && (
            <blockquote className="space-y-1.5">
              <p className="font-telugu text-base sm:text-lg leading-relaxed text-[#F7F1E5]">
                “{entry.textTe}”
              </p>
              <footer className="text-xs font-medium text-[#D4B475]">— {entry.referenceTe}</footer>
              <p className="font-telugu text-xs text-[#CFC4B0] pt-1">{entry.reflectionTe}</p>
            </blockquote>
          )}

          <div className="pt-2 border-t border-[#D4B475]/15 text-[11px] text-[#E5CA94]">
            <span className="font-semibold">Family &amp; Church Reflection: </span>
            <span className="text-[#CFC4B0]">
              Read this promise aloud together, thank God for sending Jesus as {entry.stageTitleEn.split('·')[1]?.trim() || 'our Savior'}, and pray for one another before placing an ornament.
            </span>
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between">
          <button
            type="button"
            onClick={prev}
            className="min-h-[40px] px-3 rounded-lg border border-[#D4B475]/30 text-xs text-[#F7F1E5] hover:border-[#D4B475] inline-flex items-center gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Dec {entry.day <= 1 ? 25 : entry.day - 1}</span>
          </button>
          <span className="text-xs text-[#CFC4B0] tabular-nums">
            Day {entry.day} / 25
          </span>
          <button
            type="button"
            onClick={next}
            className="min-h-[40px] px-3 rounded-lg border border-[#D4B475]/30 text-xs text-[#F7F1E5] hover:border-[#D4B475] inline-flex items-center gap-1.5"
          >
            <span>Dec {entry.day >= 25 ? 1 : entry.day + 1}</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
