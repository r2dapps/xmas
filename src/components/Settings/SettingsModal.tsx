import React, { useEffect, useRef, useState } from 'react';
import { Download, Music, Trash2, Upload, X } from 'lucide-react';
import {
  AppMode,
  AppSettings,
  AvailabilityState,
  CarolMode,
  LightColorTheme,
  LightingPreset,
  SnowfallIntensity,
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

  useEffect(() => {
    if (!isOpen) return;
    void audioService.loadBundledJesusSongs().then((list) => {
      setBundledTracks(list);
      setBundledActive(audioService.isBundledMode());
      setActiveBundledId(audioService.getActiveBundledTrackId());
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
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl p-6 text-[#F7F1E5] shadow-2xl space-y-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D4B475]/20">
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                ['default', 'Full Tree'],
                ['closeup', 'Close-Up'],
                ['top_star', 'Star Topper'],
                ['base_gifts', 'Under Tree'],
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div>
              <label htmlFor="set-tree-variant" className="block text-[11px] text-[#CFC4B0] mb-1">
                Tree Foliage
              </label>
              <select
                id="set-tree-variant"
                value={tree.variant}
                onChange={(e) => onUpdateTreeVariant(e.target.value as TreeVariant)}
                className="w-full min-h-[40px] rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 px-2.5 text-xs text-[#F7F1E5]"
              >
                <option value="nordic_spruce">Nordic Spruce</option>
                <option value="alpine_fir">Alpine Fir</option>
                <option value="frosted_cedar">Frosted Cedar</option>
              </select>
            </div>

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
                Tree Light Colors (6 Themes)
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
                Candlelight Bloom ({Math.round((settings.bloomStrength ?? 0.1) * 100)}%)
              </label>
              <input
                id="set-bloom"
                type="range"
                min={0}
                max={1.4}
                step={0.05}
                value={settings.bloomStrength ?? 0.1}
                onChange={(e) =>
                  onUpdateSettings({
                    bloomStrength: Number(e.target.value),
                  })
                }
                className="w-full accent-[#A61C24]"
              />
            </div>

            <div>
              <label htmlFor="set-carol" className="block text-[11px] text-[#CFC4B0] mb-1">
                Carol Melody ({audioService.getCurrentSelection().title})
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
