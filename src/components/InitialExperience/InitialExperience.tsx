import React from 'react';
import { ArrowRight, Heart, Sparkles, Users } from 'lucide-react';
import { AppMode, AppSettings } from '../../types/christmas';
import { PWAInstallButton } from '../Settings/PWAInstallButton';

interface InitialExperienceProps {
  mode: AppMode;
  settings: AppSettings;
  onSelectMode: (mode: AppMode) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onEnterScene: () => void;
  onStartDemo: () => void;
  onOpenTogetherPairing: () => void;
  // Kept optional for backward compatibility with existing callers
  tree?: unknown;
  onUpdateTreeVariant?: unknown;
  onUpdateLighting?: unknown;
}

export const InitialExperience: React.FC<InitialExperienceProps> = ({
  mode,
  settings,
  onSelectMode,
  onUpdateSettings,
  onEnterScene,
  onStartDemo,
  onOpenTogetherPairing,
}) => {
  return (
    <main className="fixed inset-0 z-40 overflow-y-auto bg-[radial-gradient(circle_at_50%_20%,#173828_0%,#0B1F15_65%,#050E09_100%)] text-[#F7F1E5]">
      <div className="min-h-full max-w-xl mx-auto px-5 py-8 flex flex-col justify-center gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4B475]/25 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-8 rounded-full bg-[#A61C24]" aria-hidden="true" />
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#F7F1E5] tracking-wide">
                Noel Together
              </h1>
              <p className="text-xs text-[#E5CA94]">Shared 3D Christmas Tree &amp; Advent Journey</p>
            </div>
          </div>
          <PWAInstallButton />
        </header>

        <section className="bg-[#112A1E]/92 border border-[#D4B475]/30 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl">
          <div className="rounded-xl bg-[#0B1F15]/80 border border-[#D4B475]/20 p-3.5 space-y-1">
            <p className="text-xs font-semibold text-[#E5CA94]">
              One Evergreen Tree · Any Distance · Zero Accounts
            </p>
            <p className="text-xs leading-relaxed text-[#CFC4B0]">
              Decorate a living 3D Christmas tree privately or live with loved ones &amp; church
              fellowship, share voice &amp; ornament notes, and walk the 25-day story of Christ&apos;s
              birth.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSelectMode('solo')}
              className={`min-h-[76px] flex flex-col justify-center text-left rounded-xl px-4 py-3 border transition-colors ${
                mode === 'solo'
                  ? 'bg-[#9E1B24]/35 border-[#E5CA94] text-[#F7F1E5]'
                  : 'bg-[#0B1F15]/60 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-[#E5CA94]">
                <Heart className="w-4 h-4" aria-hidden="true" />
                <span>Solo Sanctuary</span>
              </div>
              <span className="text-[11px] text-[#CFC4B0] mt-1">
                Your private encrypted Christmas tree
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('together')}
              className={`min-h-[76px] flex flex-col justify-center text-left rounded-xl px-4 py-3 border transition-colors ${
                mode === 'together'
                  ? 'bg-[#9E1B24]/35 border-[#E5CA94] text-[#F7F1E5]'
                  : 'bg-[#0B1F15]/60 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-[#E5CA94]">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Together Room</span>
              </div>
              <span className="text-[11px] text-[#CFC4B0] mt-1">
                Decorate &amp; talk live with a 5-char code
              </span>
            </button>
          </div>

          <div>
            <label htmlFor="welcome-name-input" className="block text-[11px] text-[#D4B475] mb-1">
              Your Name
            </label>
            <input
              id="welcome-name-input"
              type="text"
              maxLength={32}
              value={settings.participantName}
              onChange={(e) => onUpdateSettings({ participantName: e.target.value })}
              placeholder="e.g. Samuel"
              className="w-full min-h-[42px] rounded-xl bg-[#0B1F15] border border-[#D4B475]/30 px-3.5 text-sm text-[#F7F1E5] focus:outline-none focus:border-[#E5CA94]"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onEnterScene();
                if (mode === 'together') {
                  onOpenTogetherPairing();
                }
              }}
              className="flex-1 min-h-[46px] rounded-xl bg-[#A61C24] hover:bg-[#C4242E] text-[#F7F1E5] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{mode === 'together' ? 'Enter & Pair Room' : 'Enter Sanctuary'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onStartDemo}
              className="min-h-[46px] px-4 rounded-xl border border-[#D4B475]/45 bg-[#173828] text-[#E5CA94] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#1e4633]"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Preview Demo</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};
