import React, { useEffect, useState } from 'react';
import { Aperture, Calendar, Compass, Music, Star, TreePine, X } from 'lucide-react';
import { VerseLanguage } from '../../types/christmas';
import { ADVENT_BIBLE_DAYS, getAdventDayForDate } from '../../data/bibleVerses';
import { audioService, getDailyCarolForDate } from '../../services/audioService';

interface StarJourneyMapModalProps {
  isOpen: boolean;
  language: VerseLanguage;
  onChangeLanguage: (lang: VerseLanguage) => void;
  onOpenArForDay: (day: number) => void;
  onActivateChristmasEveVigil: () => void;
  onClose: () => void;
}

interface JourneyWaypoint {
  id: string;
  label: string;
  daysRange: [number, number];
  cx: number;
  cy: number;
}

const WAYPOINTS: JourneyWaypoint[] = [
  { id: 'prophecy', label: 'Prophecy Hill', daysRange: [1, 5], cx: 64, cy: 148 },
  { id: 'nazareth', label: 'Nazareth', daysRange: [6, 10], cx: 158, cy: 102 },
  { id: 'east_star', label: 'Star in the East', daysRange: [11, 14], cx: 266, cy: 138 },
  { id: 'road', label: 'Judean Road', daysRange: [15, 20], cx: 368, cy: 84 },
  { id: 'shepherds', label: 'Shepherds Field', daysRange: [21, 24], cx: 472, cy: 118 },
  { id: 'manger', label: 'Bethlehem Birth', daysRange: [25, 25], cx: 562, cy: 52 },
];

export function getWaypointForDay(day: number): JourneyWaypoint {
  return (
    WAYPOINTS.find((wp) => day >= wp.daysRange[0] && day <= wp.daysRange[1]) ?? WAYPOINTS[0]
  );
}

export const StarJourneyMapModal: React.FC<StarJourneyMapModalProps> = ({
  isOpen,
  language,
  onChangeLanguage,
  onOpenArForDay,
  onActivateChristmasEveVigil,
  onClose,
}) => {
  const todayDay = getAdventDayForDate();
  const [selectedDay, setSelectedDay] = useState(todayDay);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const entry = ADVENT_BIBLE_DAYS[selectedDay - 1] ?? ADVENT_BIBLE_DAYS[0];
  const waypoint = getWaypointForDay(selectedDay);
  const dailyCarol = getDailyCarolForDate(
    new Date(new Date().getFullYear(), 11, selectedDay),
    'auto',
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="star-map-title"
    >
      <div className="w-full sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 text-[#F7F1E5] shadow-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D4B475]/20">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#E5CA94]" aria-hidden="true" />
            <div>
              <h2 id="star-map-title" className="font-display text-2xl font-semibold">
                Bethlehem Star Journey · Dec 1–25
              </h2>
              <p className="text-[11px] text-[#CFC4B0]">
                Follow the North Star day by day as your Christmas tree grows toward Jesus&apos; birth
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeLanguage(language === 'en' ? 'te' : 'en')}
              className="min-h-[36px] px-3 rounded-lg bg-[#112A1E] border border-[#D4B475]/30 text-xs text-[#E5CA94]"
            >
              {language === 'en' ? 'Switch తెలుగు' : 'Switch English'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
              aria-label="Close Star Journey Map"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Visual Night Sky Map Route from Prophecy to Bethlehem Manger */}
        <div className="rounded-2xl bg-[#07150E] border border-[#D4B475]/30 p-3 sm:p-4 overflow-hidden">
          <svg
            viewBox="0 0 620 190"
            className="w-full h-auto"
            role="img"
            aria-label="Map showing the 25-day Star Journey to Bethlehem"
          >
            {/* Subtle constellations */}
            <circle cx="88" cy="36" r="1.4" fill="#E5CA94" opacity="0.55" />
            <circle cx="210" cy="48" r="1.2" fill="#F7F1E5" opacity="0.5" />
            <circle cx="322" cy="30" r="1.6" fill="#E5CA94" opacity="0.6" />
            <circle cx="430" cy="44" r="1.2" fill="#F7F1E5" opacity="0.5" />
            <circle cx="122" cy="166" r="1.1" fill="#E5CA94" opacity="0.45" />
            <circle cx="515" cy="164" r="1.3" fill="#F7F1E5" opacity="0.5" />

            {/* Rolling desert / Judean hills silhouette */}
            <path
              d="M0 165 Q120 120 260 148 T520 125 L620 112 L620 190 L0 190 Z"
              fill="#0E251A"
            />

            {/* Golden Star Trail Path */}
            <path
              d="M 64 148 Q 112 118, 158 102 T 266 138 T 368 84 T 472 118 T 562 52"
              fill="none"
              stroke="#D4B475"
              strokeWidth="2.5"
              strokeDasharray="6 5"
              strokeOpacity="0.65"
            />

            {/* Bethlehem North Star Halo at Dec 25 */}
            <circle cx="562" cy="52" r="22" fill="#D4B475" fillOpacity="0.16" />
            <path
              d="M562 24 L568 44 L588 46 L572 58 L577 77 L562 66 L547 77 L552 58 L536 46 L556 44 Z"
              fill="#E5CA94"
            />

            {WAYPOINTS.map((wp) => {
              const isCurrent = waypoint.id === wp.id;
              const isReached = selectedDay >= wp.daysRange[0];
              const labelY = wp.id === 'manger' ? wp.cy + 40 : wp.cy + 23;
              return (
                <g
                  key={wp.id}
                  onClick={() => setSelectedDay(wp.daysRange[0])}
                  className="cursor-pointer"
                >
                  <circle
                    cx={wp.cx}
                    cy={wp.cy}
                    r={isCurrent ? 10 : 7}
                    fill={wp.id === 'manger' ? '#A61C24' : isCurrent ? '#D4B475' : isReached ? '#173828' : '#0B1F15'}
                    stroke="#E5CA94"
                    strokeWidth={isCurrent ? 2.5 : 1.5}
                  />
                  <text
                    x={wp.cx}
                    y={labelY}
                    textAnchor="middle"
                    fill={isCurrent ? '#F7F1E5' : '#CFC4B0'}
                    stroke="#07150E"
                    strokeWidth="3"
                    paintOrder="stroke"
                    fontSize="10"
                    fontWeight={isCurrent ? '700' : '500'}
                  >
                    {wp.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* 25-Day Interactive Advent Calendar Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#D4B475]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              Select December Day (Today: Dec {todayDay})
            </span>
            <span>Tree Milestone: {Math.round((selectedDay / 25) * 100)}% to Nativity</span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-9 md:grid-cols-13 gap-1.5">
            {ADVENT_BIBLE_DAYS.map((d) => {
              const active = d.day === selectedDay;
              const isBirthday = d.day === 25;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  className={`h-8 rounded-lg text-xs font-mono-tabular font-semibold border transition-colors ${
                    active
                      ? isBirthday
                        ? 'bg-[#A61C24] border-[#E5CA94] text-[#F7F1E5]'
                        : 'bg-[#D4B475] border-[#E5CA94] text-[#0B1F15]'
                      : isBirthday
                        ? 'bg-[#A61C24]/30 border-[#A61C24] text-[#E5CA94]'
                        : 'bg-[#112A1E] border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/55'
                  }`}
                >
                  {d.day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Day Details, Scripture & Tree Growth Card */}
        <div className="rounded-2xl bg-[#112A1E] border border-[#D4B475]/30 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-[#E5CA94] fill-[#E5CA94]" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-[#E5CA94]">
                {language === 'te' ? entry.stageTitleTe : entry.stageTitleEn}
              </h3>
            </div>
            <span className="text-[11px] rounded-full bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 py-1 text-[#CFC4B0]">
              {waypoint.label}
            </span>
          </div>

          <blockquote
            className={`${
              language === 'te' ? 'font-telugu text-sm sm:text-base' : 'font-display text-lg sm:text-xl italic'
            } text-[#F7F1E5] leading-relaxed`}
          >
            “{language === 'te' ? entry.textTe : entry.textEn}”
          </blockquote>

          <div className="text-xs font-medium text-[#D4B475]">
            {language === 'te' ? entry.referenceTe : entry.referenceEn}
          </div>

          <p className="text-xs text-[#CFC4B0] leading-relaxed pt-1 border-t border-[#D4B475]/15">
            {language === 'te' ? entry.reflectionTe : entry.reflectionEn}
          </p>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => audioService.previewCarolForDay(selectedDay)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#173828] border border-[#D4B475]/40 text-xs font-medium text-[#E5CA94] inline-flex items-center gap-1.5 hover:border-[#D4B475]"
            >
              <Music className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Play {dailyCarol.title}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenArForDay(selectedDay);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#A61C24] hover:bg-[#C4242E] text-xs font-semibold text-[#F7F1E5] inline-flex items-center gap-1.5"
            >
              <Aperture className="w-3.5 h-3.5 text-[#E5CA94]" aria-hidden="true" />
              <span>Capture Dec {selectedDay} AR Post</span>
            </button>

            {selectedDay >= 24 && (
              <button
                type="button"
                onClick={onActivateChristmasEveVigil}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#D4B475] text-[#0B1F15] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <TreePine className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light Nativity Glow</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
