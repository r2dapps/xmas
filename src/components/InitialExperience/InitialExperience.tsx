import React from 'react';
import { ArrowRight, Globe, Heart, Snowflake, TreePine, Users, Volume2, VolumeX } from 'lucide-react';
import {
  AppMode,
  AppSettings,
  LightingPreset,
  SnowfallIntensity,
  TreeState,
  TreeVariant,
  VerseLanguage,
} from '../../types/christmas';
import { getCommonTimezones } from '../../utils/timezone';
import { PWAInstallButton } from '../Settings/PWAInstallButton';

interface InitialExperienceProps {
  mode: AppMode;
  settings: AppSettings;
  tree: TreeState;
  onSelectMode: (mode: AppMode) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateTreeVariant: (variant: TreeVariant) => void;
  onUpdateLighting: (lighting: LightingPreset) => void;
  onEnterScene: () => void;
  onStartDemo: () => void;
  onOpenTogetherPairing: () => void;
}

const TREE_VARIANTS: { id: TreeVariant; label: string }[] = [
  { id: 'nordic_spruce', label: 'Nordic Spruce' },
  { id: 'alpine_fir', label: 'Alpine Fir' },
  { id: 'frosted_cedar', label: 'Frosted Cedar' },
];

const LIGHTING_OPTIONS: { id: LightingPreset; label: string }[] = [
  { id: 'candlelight_evening', label: 'Candlelight' },
  { id: 'midnight_starlight', label: 'Starlight' },
  { id: 'christmas_eve_glow', label: 'Christmas Eve' },
];

const SNOW_OPTIONS: { id: SnowfallIntensity; label: string }[] = [
  { id: 'gentle', label: 'Gentle Snow' },
  { id: 'flurry', label: 'Flurry' },
  { id: 'still', label: 'Still Night' },
];

export const InitialExperience: React.FC<InitialExperienceProps> = ({
  mode,
  settings,
  tree,
  onSelectMode,
  onUpdateSettings,
  onUpdateTreeVariant,
  onUpdateLighting,
  onEnterScene,
  onStartDemo,
  onOpenTogetherPairing,
}) => {
  const timezones = getCommonTimezones(settings.detectedTimezone);

  return (
    <main className="fixed inset-0 z-40 overflow-y-auto bg-[#0B1F15] text-[#F7F1E5]">
      <div className="min-h-full max-w-4xl mx-auto px-5 py-7 flex flex-col justify-center gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#A61C24]/45 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-8 rounded-full bg-[#A61C24]" aria-hidden="true" />
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#F7F1E5] tracking-wide">
                Noel Together
              </h1>
              <p className="text-xs text-[#CFC4B0]">3D Shared Christmas Tree</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <PWAInstallButton />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Mode, Tree & Atmosphere */}
          <section className="lg:col-span-7 bg-[#112A1E] border border-[#D4B475]/25 rounded-2xl p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onSelectMode('solo')}
                className={`min-h-[72px] flex flex-col justify-center text-left rounded-xl px-4 py-3 border transition-colors ${
                  mode === 'solo'
                    ? 'bg-[#9E1B24]/30 border-[#D4B475] text-[#F7F1E5]'
                    : 'bg-[#0B1F15]/60 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#E5CA94]">
                  <Heart className="w-4 h-4" aria-hidden="true" />
                  <span>Solo Tree</span>
                </div>
                <span className="text-[11px] text-[#CFC4B0] mt-1">Personal vault &amp; pace</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectMode('together')}
                className={`min-h-[72px] flex flex-col justify-center text-left rounded-xl px-4 py-3 border transition-colors ${
                  mode === 'together'
                    ? 'bg-[#9E1B24]/30 border-[#D4B475] text-[#F7F1E5]'
                    : 'bg-[#0B1F15]/60 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#E5CA94]">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Together P2P</span>
                </div>
                <span className="text-[11px] text-[#CFC4B0] mt-1">Shared live tree &amp; chat</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#D4B475]/15 space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D4B475]">
                <TreePine className="w-4 h-4" aria-hidden="true" />
                <span>Evergreen &amp; Lighting</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {TREE_VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onUpdateTreeVariant(v.id)}
                    className={`min-h-[42px] rounded-lg px-2.5 py-2 text-xs font-medium border transition-colors ${
                      tree.variant === v.id
                        ? 'bg-[#173828] border-[#D4B475] text-[#F7F1E5]'
                        : 'bg-[#0B1F15]/50 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/45'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {LIGHTING_OPTIONS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onUpdateLighting(l.id)}
                    className={`min-h-[40px] rounded-lg px-2.5 py-2 text-xs font-medium border transition-colors ${
                      tree.lighting === l.id
                        ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                        : 'bg-[#0B1F15]/50 text-[#CFC4B0] border-[#D4B475]/20 hover:border-[#D4B475]/45'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#D4B475]/15 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-medium text-[#D4B475] mb-1.5">Snowfall</span>
                <div className="flex gap-1.5">
                  {SNOW_OPTIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onUpdateSettings({ snowfall: s.id })}
                      className={`flex-1 min-h-[40px] rounded-lg px-2 text-xs font-medium whitespace-nowrap border transition-colors ${
                        settings.snowfall === s.id
                          ? 'bg-[#173828] border-[#D4B475] text-[#F7F1E5]'
                          : 'bg-[#0B1F15]/50 border-[#D4B475]/20 text-[#CFC4B0]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-[#D4B475] mb-1.5">Orbit</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ autoRotateCamera: !settings.autoRotateCamera })}
                  className={`w-full min-h-[40px] rounded-lg px-3 text-xs font-medium border transition-colors ${
                    settings.autoRotateCamera
                      ? 'bg-[#173828] border-[#D4B475] text-[#F7F1E5]'
                      : 'bg-[#0B1F15]/50 border-[#D4B475]/20 text-[#CFC4B0]'
                  }`}
                >
                  {settings.autoRotateCamera ? 'Auto-Orbit: On' : 'Auto-Orbit: Off'}
                </button>
              </div>
            </div>
          </section>

          {/* Right: Name, Audio, Language, Actions */}
          <section className="lg:col-span-5 bg-[#112A1E] border border-[#D4B475]/25 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="intro-participant-name"
                  className="block text-[11px] font-medium text-[#D4B475] mb-1"
                >
                  Name
                </label>
                <input
                  id="intro-participant-name"
                  type="text"
                  maxLength={32}
                  value={settings.participantName}
                  onChange={(e) => onUpdateSettings({ participantName: e.target.value })}
                  className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-3 text-sm text-[#F7F1E5] focus:outline-none focus:border-[#D4B475]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="intro-volume" className="text-[11px] font-medium text-[#D4B475]">
                    Ambience
                  </label>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ soundMuted: !settings.soundMuted })}
                    className="inline-flex items-center gap-1 text-xs text-[#F7F1E5] hover:text-[#D4B475]"
                  >
                    {settings.soundMuted ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>On</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  id="intro-volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) =>
                    onUpdateSettings({
                      soundVolume: Number(e.target.value),
                      soundMuted: false,
                    })
                  }
                  className="w-full accent-[#A61C24]"
                />
              </div>

              <div>
                <span className="block text-[11px] font-medium text-[#D4B475] mb-1.5">
                  Scripture
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['en', 'te'] as VerseLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onUpdateSettings({ verseLanguage: lang })}
                      className={`min-h-[38px] rounded-lg px-3 text-xs font-medium border transition-colors ${
                        settings.verseLanguage === lang
                          ? 'bg-[#173828] border-[#D4B475] text-[#F7F1E5]'
                          : 'bg-[#0B1F15]/50 border-[#D4B475]/20 text-[#CFC4B0]'
                      }`}
                    >
                      {lang === 'en' ? 'English' : 'తెలుగు'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="intro-timezone"
                  className="flex items-center gap-1.5 text-[11px] font-medium text-[#D4B475] mb-1"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Time Zone</span>
                </label>
                <select
                  id="intro-timezone"
                  value={settings.displayTimezone}
                  onChange={(e) => onUpdateSettings({ displayTimezone: e.target.value })}
                  className="w-full min-h-[38px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5] focus:outline-none focus:border-[#D4B475]"
                >
                  {timezones.map((tz) => (
                    <option key={tz.id} value={tz.id}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#D4B475]/15">
              {mode === 'together' && (
                <button
                  type="button"
                  onClick={onOpenTogetherPairing}
                  className="w-full min-h-[40px] rounded-lg border border-[#D4B475]/50 bg-[#173828] text-[#F7F1E5] text-xs font-medium hover:border-[#D4B475] transition-colors px-4"
                >
                  Pair Partner (WebRTC)
                </button>
              )}

              <div className="grid grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={onStartDemo}
                  className="col-span-2 min-h-[46px] rounded-lg border border-[#D4B475]/50 bg-[#173828] text-[#E5CA94] font-semibold text-xs hover:border-[#D4B475] transition-colors flex items-center justify-center gap-1.5 px-3"
                >
                  <Snowflake className="w-4 h-4" aria-hidden="true" />
                  <span>Demo</span>
                </button>
                <button
                  type="button"
                  onClick={onEnterScene}
                  className="col-span-3 min-h-[46px] rounded-lg bg-[#A61C24] text-[#F7F1E5] font-semibold text-sm hover:bg-[#C4242E] transition-colors flex items-center justify-center gap-2 px-4"
                >
                  <span>{mode === 'solo' ? 'Enter Tree' : 'Shared Tree'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};
