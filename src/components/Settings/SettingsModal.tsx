import React, { useEffect, useRef, useState } from 'react';
import { Download, Music, Trash2, Upload, X } from 'lucide-react';
import {
  AppMode,
  AppSettings,
  AvailabilityState,
  CarolMode,
  GroundTheme,
  LightAnimationMode,
  LightColorTheme,
  LightingPreset,
  LightPatternDesign,
  SkyTheme,
  SnowfallIntensity,
  TreeBaseStyle,
  TreeState,
  TreeVariant,
} from '../../types/christmas';
import { getCommonTimezones } from '../../utils/timezone';
import { audioService, BundledTrackInfo, CustomTrackInfo } from '../../services/audioService';
import { CameraPreset } from '../ChristmasScene/ChristmasScene';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  mode: AppMode;
  settings: AppSettings;
  tree: TreeState;
  availability: AvailabilityState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateTreeVariant: (variant: TreeVariant) => void;
  onUpdateLighting: (lighting: LightingPreset) => void;
  onUpdateIntervalHours: (hours: number) => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onSwitchMode: (mode: AppMode) => void;
  onOpenChurchShare: () => void;
  onEnterSanctuaryView: () => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
  onReturnToSetup: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  mode,
  settings,
  tree,
  availability,
  onUpdateSettings,
  onUpdateTreeVariant,
  onUpdateLighting,
  onUpdateIntervalHours,
  onSelectCameraPreset,
  onSwitchMode,
  onOpenChurchShare,
  onEnterSanctuaryView,
  onExportBackup,
  onImportBackup,
  onReturnToSetup,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [customTracks, setCustomTracks] = useState<CustomTrackInfo[]>(() =>
    audioService.getCustomTracks(),
  );
  const [activeTrackId, setActiveTrackId] = useState<string | null>(() =>
    audioService.getActiveCustomTrackId(),
  );
  const [bundledTracks, setBundledTracks] = useState<BundledTrackInfo[]>(() =>
    audioService.getBundledJesusSongs(),
  );
  const [bundledActive, setBundledActive] = useState<boolean>(() => audioService.isBundledMode());
  const [activeBundledId, setActiveBundledId] = useState<string | null>(() =>
    audioService.getActiveBundledTrackId(),
  );

  const [activeCarolTitle, setActiveCarolTitle] = useState<string>(() =>
    audioService.getCurrentSelection().title,
  );

  useEffect(() => {
    if (!isOpen) return;
    setCustomTracks(audioService.getCustomTracks());
    setActiveTrackId(audioService.getActiveCustomTrackId());
    setBundledActive(audioService.isBundledMode());
    setActiveBundledId(audioService.getActiveBundledTrackId());
    setActiveCarolTitle(audioService.getCurrentSelection().title);

    void audioService.loadBundledJesusSongs().then((list) => {
      setBundledTracks(list);
      setBundledActive(audioService.isBundledMode());
      setActiveBundledId(audioService.getActiveBundledTrackId());
    });

    return audioService.subscribePlayback(() => {
      setCustomTracks(audioService.getCustomTracks());
      setActiveTrackId(audioService.getActiveCustomTrackId());
      setBundledActive(audioService.isBundledMode());
      setActiveBundledId(audioService.getActiveBundledTrackId());
      setActiveCarolTitle(audioService.getCurrentSelection().title);
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAudioFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const updated = await audioService.saveCustomAudioFiles(files);
      setCustomTracks(updated);
      setActiveTrackId(audioService.getActiveCustomTrackId());
      onUpdateSettings({ soundMuted: false });
    } catch {
      setBackupMessage('Could not load audio file(s) from device storage.');
    }
    e.target.value = '';
  };

  const timezones = getCommonTimezones(settings.detectedTimezone);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupMessage(null);
    try {
      await onImportBackup(file);
      setBackupMessage(`Imported ${mode} backup successfully.`);
    } catch (err) {
      setBackupMessage(err instanceof Error ? err.message : 'Failed to import backup.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-stretch justify-center sm:justify-end bg-black/50 sm:bg-black/25 p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full sm:max-w-md max-h-[88vh] sm:max-h-full sm:h-full overflow-y-auto bg-[#0F261A]/98 border-t sm:border-t-0 sm:border-l border-[#D4B475]/40 rounded-t-3xl sm:rounded-none sm:rounded-l-2xl px-5 pb-6 pt-0 text-[#F7F1E5] shadow-2xl space-y-5">
        <div className="sticky top-0 z-10 bg-[#0F261A] flex items-center justify-between gap-4 pt-5 pb-4 border-b border-[#D4B475]/20">
          <div>
            <h2 id="settings-modal-title" className="font-display text-2xl font-semibold">
              Settings
            </h2>
            <p className="text-[11px] text-[#CFC4B0] mt-0.5">
              {mode === 'solo' ? 'Solo Vault' : 'Together Vault'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
              aria-label="Close settings"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mode & Church Sharing (great for mobile & church projectors) */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-medium text-[#D4B475]">Sanctuary Mode &amp; Sharing</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => onSwitchMode('solo')}
              className={`min-h-[40px] rounded-lg border text-xs font-medium ${
                mode === 'solo'
                  ? 'bg-[#A61C24] border-[#D4B475] text-[#F7F1E5]'
                  : 'bg-[#112A1E] border-[#D4B475]/25 text-[#CFC4B0]'
              }`}
            >
              Solo Tree
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('together')}
              className={`min-h-[40px] rounded-lg border text-xs font-medium ${
                mode === 'together'
                  ? 'bg-[#A61C24] border-[#D4B475] text-[#F7F1E5]'
                  : 'bg-[#112A1E] border-[#D4B475]/25 text-[#CFC4B0]'
              }`}
            >
              Together P2P
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenChurchShare();
              }}
              className="min-h-[40px] rounded-lg border border-[#D4B475]/40 bg-[#173828] text-xs font-medium text-[#E5CA94]"
            >
              Church QR
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterSanctuaryView();
              }}
              className="min-h-[40px] rounded-lg border border-[#D4B475]/40 bg-[#173828] text-xs font-medium text-[#E5CA94]"
            >
              Sanctuary View
            </button>
          </div>
        </section>

        {/* Camera & Visuals */}
        <section className="space-y-3">
          <h3 className="text-xs font-medium text-[#D4B475]">Camera Views &amp; Atmosphere</h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(
              [
                ['default', 'Full Tree'],
                ['closeup', 'Close-Up'],
                ['top_star', 'Star Topper'],
                ['base_gifts', 'Under Tree'],
                ['train_follow', 'Follow Train'],
              ] as [CameraPreset, string][]
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onSelectCameraPreset(preset);
                  onClose();
                }}
                className="min-h-[40px] rounded-lg border border-[#D4B475]/30 bg-[#112A1E] text-xs text-[#F7F1E5] hover:border-[#D4B475]"
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tree Design Visual Previews (3 Base Shapes × 6 Styles in balanced 3x2 grid) */}
          <div className="rounded-xl bg-[#0B1F15]/60 border border-[#D4B475]/20 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="block text-[11px] font-medium text-[#E5CA94]">Christmas Tree Design</span>
              <div className="grid grid-cols-3 rounded-lg border border-[#D4B475]/30 p-0.5 bg-[#0B1F15]">
                {(
                  [
                    ['classic', 'Classic'],
                    ['feathered', 'Feathered'],
                    ['royal_noble', 'Grand Noble'],
                  ] as [TreeBaseStyle, string][]
                ).map(([bId, bLabel]) => (
                  <button
                    key={bId}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ treeBaseStyle: bId });
                      if (bId !== 'feathered' && tree.variant === 'feathered_pine') {
                        onUpdateTreeVariant('nordic_spruce');
                      }
                    }}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      (settings.treeBaseStyle ?? 'classic') === bId
                        ? 'bg-[#D4B475] text-[#0B1F15]'
                        : 'text-[#CFC4B0]'
                    }`}
                  >
                    {bLabel}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'nordic_spruce', label: 'Nordic', base: '#123823', tip: '#24583a' },
                  { id: 'alpine_fir', label: 'Blue Spruce', base: '#103542', tip: '#266575' },
                  { id: 'frosted_cedar', label: 'Frosted', base: '#143c2c', tip: '#d8e6ec' },
                  { id: 'white_snow', label: 'Ivory Snow', base: '#cbd5dc', tip: '#f4f7f9' },
                  { id: 'golden_tips', label: 'Golden Tips', base: '#103a24', tip: '#d4b475' },
                  { id: 'crimson_berry', label: 'Holly & Gold', base: '#103622', tip: '#a81d28' },
                ] as const
              ).map((item) => {
                const active = tree.variant === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateTreeVariant(item.id)}
                    className={`rounded-xl p-2 border text-center transition-colors flex flex-col items-center gap-1 ${
                      active
                        ? 'bg-[#173828] border-[#E5CA94] text-[#E5CA94]'
                        : 'bg-[#0B1F15]/75 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                    }`}
                  >
                    <svg viewBox="0 0 40 44" className="w-7 h-8" aria-hidden="true">
                      <polygon points="20,4 32,20 8,20" fill={item.tip} />
                      <polygon points="20,12 35,30 5,30" fill={item.base} />
                      <polygon points="20,20 38,39 2,39" fill={item.base} />
                      <rect x="17" y="39" width="6" height="4" fill="#6b4426" />
                    </svg>
                    <span className="text-[10px] font-medium leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sky Mood Visual Previews (6 in 3x2 + featured full-width Bethlehem Starlight banner) */}
          <div className="rounded-xl bg-[#0B1F15]/60 border border-[#D4B475]/20 p-3 space-y-2">
            <span className="block text-[11px] font-medium text-[#E5CA94]">Night Sky Theme</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'evening_pine', label: 'Evening', top: '#05140c', bot: '#3b2818' },
                  { id: 'midnight_indigo', label: 'Midnight', top: '#020714', bot: '#1c3f55' },
                  { id: 'golden_sunset', label: 'Sunset', top: '#161224', bot: '#9b5432' },
                  { id: 'aurora_borealis', label: 'Aurora', top: '#041418', bot: '#226854' },
                  { id: 'dawn_rose', label: 'Dawn Rose', top: '#11152b', bot: '#7a4a4c' },
                  { id: 'starlit_velvet', label: 'Velvet', top: '#12081a', bot: '#5c273a' },
                ] as { id: SkyTheme; label: string; top: string; bot: string }[]
              ).map((s) => {
                const active = (settings.skyTheme ?? 'evening_pine') === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onUpdateSettings({ skyTheme: s.id })}
                    className={`rounded-xl p-2 border text-center transition-colors flex flex-col items-center gap-1 ${
                      active
                        ? 'bg-[#173828] border-[#E5CA94] text-[#E5CA94]'
                        : 'bg-[#0B1F15]/75 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                    }`}
                  >
                    <span
                      className="w-full h-5 rounded-md border border-white/20"
                      style={{ background: `linear-gradient(180deg, ${s.top}, ${s.bot})` }}
                      aria-hidden="true"
                    />
                    <span className="text-[10px] font-medium leading-tight">{s.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onUpdateSettings({ skyTheme: 'bethlehem_night' })}
                className={`col-span-2 sm:col-span-3 rounded-xl px-3 py-2 border transition-colors flex items-center justify-between gap-3 ${
                  (settings.skyTheme ?? 'evening_pine') === 'bethlehem_night'
                    ? 'bg-[#173828] border-[#E5CA94] text-[#E5CA94]'
                    : 'bg-[#0B1F15]/75 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                }`}
              >
                <span className="text-[11px] font-medium">Bethlehem Starlight</span>
                <span
                  className="w-24 h-4 rounded-md border border-white/20 shrink-0"
                  style={{ background: 'linear-gradient(90deg, #020918, #0b2138, #624420)' }}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Ground Theme Visual Previews (6 in 2x3 + featured full-width Bethlehem Courtyard) */}
          <div className="rounded-xl bg-[#0B1F15]/60 border border-[#D4B475]/20 p-3 space-y-2">
            <span className="block text-[11px] font-medium text-[#E5CA94]">Christmas Ground Theme</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'christmas_plaza', label: 'Theme Plaza', snow: '#d9e1dc', path: '#2f3b35' },
                  { id: 'snow_meadow', label: 'Snow Meadow', snow: '#eef4f8', path: '#c8d9e2' },
                  { id: 'frozen_lake', label: 'Frozen Lake', snow: '#dbe9f2', path: '#7fb4d4' },
                  { id: 'starlight_ice', label: 'Starlight Ice', snow: '#b7d4ec', path: '#243b55' },
                  { id: 'candlelit_village', label: 'Candle Village', snow: '#dfd2be', path: '#4b3626' },
                  { id: 'pine_hills', label: 'Pine Hills', snow: '#c5d6cb', path: '#213529' },
                ] as { id: GroundTheme; label: string; snow: string; path: string }[]
              ).map((g) => {
                const active = (settings.groundTheme ?? 'christmas_plaza') === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onUpdateSettings({ groundTheme: g.id })}
                    className={`rounded-xl p-2 border text-left transition-colors flex items-center gap-2 ${
                      active
                        ? 'bg-[#173828] border-[#E5CA94] text-[#E5CA94]'
                        : 'bg-[#0B1F15]/75 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-md border border-white/25 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${g.snow} 55%, ${g.path} 55%)` }}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-medium leading-tight">{g.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onUpdateSettings({ groundTheme: 'nativity_courtyard' })}
                className={`col-span-2 rounded-xl p-2 border text-left transition-colors flex items-center gap-2.5 ${
                  (settings.groundTheme ?? 'christmas_plaza') === 'nativity_courtyard'
                    ? 'bg-[#173828] border-[#E5CA94] text-[#E5CA94]'
                    : 'bg-[#0B1F15]/75 border-[#D4B475]/20 text-[#CFC4B0] hover:border-[#D4B475]/50'
                }`}
              >
                <span
                  className="w-6 h-6 rounded-md border border-white/25 shrink-0"
                  style={{ background: 'linear-gradient(135deg, #d5c9b6 55%, #5d4736 55%)' }}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium leading-tight">Bethlehem Courtyard</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">

            <div>
              <label htmlFor="set-lighting" className="block text-[11px] text-[#CFC4B0] mb-1">
                Lighting
              </label>
              <select
                id="set-lighting"
                value={tree.lighting}
                onChange={(e) => onUpdateLighting(e.target.value as LightingPreset)}
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="candlelight_evening">Candlelight Evening</option>
                <option value="midnight_starlight">Midnight Starlight</option>
                <option value="christmas_eve_glow">Christmas Eve Glow</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-light-colors" className="block text-[11px] text-[#CFC4B0] mb-1">
                Tree Light Colors (8 Themes)
              </label>
              <select
                id="set-light-colors"
                value={settings.lightColorTheme ?? 'warm_gold'}
                onChange={(e) =>
                  onUpdateSettings({ lightColorTheme: e.target.value as LightColorTheme })
                }
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="warm_gold">Warm Champagne Gold</option>
                <option value="multicolor">Classic Multicolor</option>
                <option value="noel_classic">Noel Crimson &amp; Gold</option>
                <option value="frosted_ice">Frosted Winter Ice</option>
                <option value="aurora_emerald">Aurora Emerald &amp; Gold</option>
                <option value="candy_cane">Candy Cane Red &amp; Pearl</option>
                <option value="bethlehem_starlight">Bethlehem Starlight</option>
                <option value="royal_crimson_gold">Royal Crimson &amp; Gold</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-light-anim" className="block text-[11px] text-[#CFC4B0] mb-1">
                Light Animation Mode
              </label>
              <select
                id="set-light-anim"
                value={settings.lightAnimation ?? 'twinkle'}
                onChange={(e) =>
                  onUpdateSettings({ lightAnimation: e.target.value as LightAnimationMode })
                }
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="twinkle">Warm Twinkle</option>
                <option value="rgb_chase">RGB Running Chase</option>
                <option value="wave">Vertical Wave</option>
                <option value="breathing">Gentle Breathing</option>
                <option value="sparkle">Starlight Sparkle</option>
                <option value="candle_flicker">Candlelight Flicker</option>
                <option value="aurora_sweep">Aurora Ribbon Sweep</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-light-pattern" className="block text-[11px] text-[#CFC4B0] mb-1">
                Light Garland Design
              </label>
              <select
                id="set-light-pattern"
                value={settings.lightPattern ?? 'spiral'}
                onChange={(e) =>
                  onUpdateSettings({ lightPattern: e.target.value as LightPatternDesign })
                }
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="spiral">Classic Spiral Garland</option>
                <option value="vertical_cascade">Vertical Cascade Strands</option>
                <option value="ring_tiers">Concentric Ring Tiers</option>
                <option value="cathedral_drape">Cathedral Swag Drapes</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-snow" className="block text-[11px] text-[#CFC4B0] mb-1">
                Snowfall
              </label>
              <select
                id="set-snow"
                value={settings.snowfall}
                onChange={(e) => onUpdateSettings({ snowfall: e.target.value as SnowfallIntensity })}
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="gentle">Gentle Snow</option>
                <option value="flurry">Winter Flurry</option>
                <option value="still">Still Night</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor="set-volume" className="block text-[11px] text-[#CFC4B0] mb-1">
                Music Volume ({Math.round(settings.soundVolume * 100)}%)
              </label>
              <input
                id="set-volume"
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
                className="w-full accent-[#D4B475]"
              />
            </div>

            <div>
              <label htmlFor="set-bloom" className="block text-[11px] text-[#CFC4B0] mb-1">
                Candlelight Bloom ({Math.round((settings.bloomStrength ?? 0.03) * 100)}%)
              </label>
              <input
                id="set-bloom"
                type="range"
                min={0}
                max={1.4}
                step={0.01}
                value={settings.bloomStrength ?? 0.03}
                onChange={(e) =>
                  onUpdateSettings({
                    bloomStrength: Number(e.target.value),
                  })
                }
                className="w-full accent-[#A61C24]"
              />
            </div>

            <div>
              <label htmlFor="set-mist" className="block text-[11px] text-[#CFC4B0] mb-1">
                Mountain Mist ({Math.round((settings.mountainMist ?? 0.45) * 100)}%)
              </label>
              <input
                id="set-mist"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={settings.mountainMist ?? 0.45}
                onChange={(e) =>
                  onUpdateSettings({
                    mountainMist: Number(e.target.value),
                  })
                }
                className="w-full accent-[#D4B475]"
              />
            </div>

            <div>
              <label htmlFor="set-carol" className="block text-[11px] text-[#CFC4B0] mb-1">
                Carol Melody ({activeCarolTitle})
              </label>
              <select
                id="set-carol"
                value={settings.carolMode ?? 'auto'}
                onChange={(e) => {
                  const next = e.target.value as CarolMode;
                  onUpdateSettings({ carolMode: next, soundMuted: false });
                  audioService.setCarolMode(next);
                  audioService.start();
                }}
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="auto">Auto (Daily + Dec 25 Jingle Bells)</option>
                <option value="jingle_bells">Jingle Bells (Festive Chimes)</option>
                <option value="silent_night">Silent Night (Candlelight)</option>
                <option value="joy_to_world">Joy to the World</option>
                <option value="advent_harp">Bethlehem Star Harp</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => onUpdateSettings({ autoRotateCamera: !settings.autoRotateCamera })}
                className="w-full min-h-[40px] rounded-lg border border-[#D4B475]/30 bg-[#112A1E] text-xs text-[#F7F1E5]"
              >
                {settings.autoRotateCamera ? 'Auto-Orbit: On' : 'Auto-Orbit: Off'}
              </button>
            </div>
          </div>

          {/* Custom Music Playlist from Device Storage */}
          <div className="pt-2 space-y-2.5 rounded-lg bg-[#0B1F15]/80 border border-[#D4B475]/25 px-3 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[#E5CA94]">
                  Custom Music from Device Storage
                </p>
                <p className="text-[11px] text-[#CFC4B0] truncate">
                  {customTracks.length > 0
                    ? `${customTracks.length} track(s) in playlist`
                    : 'Using built-in procedural carols'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="min-h-[36px] px-3 rounded-lg border border-[#D4B475]/45 bg-[#173828] text-xs font-medium text-[#F7F1E5] inline-flex items-center gap-1.5"
                >
                  <Music className="w-3.5 h-3.5 text-[#D4B475]" aria-hidden="true" />
                  <span>Add Audio Files</span>
                </button>
                {customTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      void audioService.clearCustomAudio();
                      setCustomTracks([]);
                      setActiveTrackId(null);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-[#D4B475]/30 text-xs text-[#CFC4B0] hover:text-[#F7F1E5]"
                    title="Clear all custom tracks and use procedural carols"
                    aria-label="Clear all custom audio"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  multiple
                  onChange={(e) => void handleAudioFileChange(e)}
                  className="hidden"
                />
              </div>
            </div>

            {customTracks.length > 0 && (
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                {customTracks.map((track) => {
                  const isActive = track.id === activeTrackId;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs border ${
                        isActive
                          ? 'bg-[#173828] border-[#D4B475]/55 text-[#E5CA94]'
                          : 'bg-[#0B1F15]/60 border-[#D4B475]/15 text-[#CFC4B0]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          audioService.playCustomTrackById(track.id);
                          setActiveTrackId(track.id);
                          onUpdateSettings({ soundMuted: false });
                        }}
                        className="flex-1 text-left truncate"
                      >
                        {track.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void audioService.removeCustomTrack(track.id).then((rest) => {
                            setCustomTracks(rest);
                            setActiveTrackId(audioService.getActiveCustomTrackId());
                          });
                        }}
                        aria-label={`Remove ${track.name}`}
                        className="text-[#CFC4B0] hover:text-[#fca5a5] p-1"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Opt-in Jesus Songs Collection (Dynamically loaded from public/Jesus_songs) */}
          {bundledTracks.length > 0 && (
            <div className="pt-2 space-y-2.5 rounded-lg bg-[#0B1F15]/80 border border-[#D4B475]/25 px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-[#E5CA94]">
                    Jesus Songs Collection ({bundledTracks.length} Tracks)
                  </p>
                  <p className="text-[11px] text-[#CFC4B0]">
                    {bundledActive
                      ? 'Playing from Jesus Songs folder'
                      : 'Optional · Built-in procedural carols remain default'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (bundledActive) {
                      audioService.disableBundledJesusSongs();
                      setBundledActive(false);
                    } else {
                      void audioService.enableBundledJesusSongs().then(() => {
                        setBundledActive(true);
                        setActiveBundledId(audioService.getActiveBundledTrackId());
                        onUpdateSettings({ soundMuted: false });
                      });
                    }
                  }}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium transition-colors ${
                    bundledActive
                      ? 'bg-[#A61C24] border-[#E5CA94]/50 text-[#F7F1E5]'
                      : 'bg-[#173828] border-[#D4B475]/45 text-[#F7F1E5]'
                  }`}
                >
                  {bundledActive ? 'Use Default Carols' : 'Play Jesus Songs'}
                </button>
              </div>

              {bundledActive && (
                <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                  {bundledTracks.map((track) => {
                    const isCurrent = track.id === activeBundledId;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          void audioService.enableBundledJesusSongs(track.id).then(() => {
                            setActiveBundledId(track.id);
                            onUpdateSettings({ soundMuted: false });
                          });
                        }}
                        className={`w-full text-left truncate rounded-md px-2.5 py-1.5 text-xs border ${
                          isCurrent
                            ? 'bg-[#173828] border-[#D4B475]/55 text-[#E5CA94]'
                            : 'bg-[#0B1F15]/60 border-[#D4B475]/15 text-[#CFC4B0] hover:text-[#F7F1E5]'
                        }`}
                      >
                        {track.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="text-[10px] leading-relaxed text-[#CFC4B0]/75">
                Credits: Worship &amp; Christmas tracks by Hosanna Ministries, Raj Prakash Paul &amp; Jessy Paul, Giftson Durai, Sharon Sisters, Joshua Shaik, Joshua Gariki, Prabhu Pammi, Akshaya Praveen, Ps. Enosh Kumar, and A.B. Masilamani.
              </p>
            </div>
          )}
        </section>

        {/* Time Zone & Shared Credit Interval */}
        <section className="pt-4 border-t border-[#D4B475]/15 space-y-3">
          <h3 className="text-xs font-medium text-[#D4B475]">Time Zone &amp; Shared Cadence</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="set-timezone" className="block text-[11px] text-[#CFC4B0] mb-1">
                Your Local Display Time Zone
              </label>
              <select
                id="set-timezone"
                value={settings.displayTimezone}
                onChange={(e) => onUpdateSettings({ displayTimezone: e.target.value })}
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                {timezones.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'together' && (
              <div>
                <label htmlFor="set-interval" className="block text-[11px] text-[#CFC4B0] mb-1">
                  Shared Refresh Interval (5–7 hours)
                </label>
                <select
                  id="set-interval"
                  value={availability.intervalHours}
                  onChange={(e) => onUpdateIntervalHours(Number(e.target.value))}
                  className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
                >
                  <option value={5}>Every 5 hours (2 ornaments)</option>
                  <option value={6}>Every 6 hours (2 ornaments)</option>
                  <option value={7}>Every 7 hours (2 ornaments)</option>
                </select>
              </div>
            )}
          </div>
        </section>

        {/* Local Backup & Restore */}
        <section className="pt-4 border-t border-[#D4B475]/15 space-y-3">
          <h3 className="text-xs font-medium text-[#D4B475]">
            Backup &amp; Restore ({mode === 'solo' ? 'Solo' : 'Together'})
          </h3>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onExportBackup}
              className="min-h-[42px] px-4 rounded-lg border border-[#D4B475]/45 bg-[#173828] text-xs font-medium text-[#F7F1E5] inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-lg border border-[#D4B475]/45 bg-[#112A1E] text-xs font-medium text-[#F7F1E5] inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span>Import JSON Backup</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          {backupMessage && (
            <p role="status" className="text-xs text-[#E5CA94]">
              {backupMessage}
            </p>
          )}
        </section>

        <div className="pt-3 border-t border-[#D4B475]/15 flex justify-between items-center">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReturnToSetup();
            }}
            className="min-h-[40px] px-3 rounded-lg text-xs text-[#CFC4B0] hover:text-[#F7F1E5]"
          >
            Welcome Studio
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
