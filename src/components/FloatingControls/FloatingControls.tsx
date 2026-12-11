import React, { useEffect, useState } from 'react';
import {
  Aperture,
  BookOpen,
  Camera,
  Church,
  Compass,
  Disc3,
  Flame,
  HeartHandshake,
  Lock,
  Mic,
  MicOff,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Settings,
  Share2,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Snowflake,
  Star,
  TrainFront,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  AppMode,
  GroundTheme,
  SkyTheme,
  TreeBaseStyle,
  TreeVariant,
  VerseLanguage,
} from '../../types/christmas';
import { AudioPlaybackState, audioService } from '../../services/audioService';
import { PeerConnectionState, VoiceState } from '../../services/webrtcService';
import { ConnectionStatus } from '../ConnectionStatus/ConnectionStatus';

export interface WhisperVerseData {
  text: string;
  reference: string;
  language: VerseLanguage;
}

interface FloatingControlsProps {
  mode: AppMode;
  dockCollapsed: boolean;
  idleDim: boolean;
  onToggleDock: () => void;
  onSwitchMode: (mode: AppMode) => void;
  onOpenCollection: () => void;
  onOpenBible: () => void;
  onOpenStarMap: () => void;
  onOpenArStudio: () => void;
  onOpenJournal: () => void;
  onOpenSnapshots: () => void;
  onOpenSettings: () => void;
  onOpenConnect: () => void;
  onOpenChurchShare: () => void;
  onShareLink: () => void;
  onLightTree: () => void;
  onCycleLightAnim?: () => void;
  onCycleLightPattern?: () => void;
  onFollowTrain?: () => void;
  onResetCamera?: () => void;
  treeBaseStyle?: TreeBaseStyle;
  treeVariant?: TreeVariant;
  skyTheme?: SkyTheme;
  groundTheme?: GroundTheme;
  bloomStrength?: number;
  mountainMist?: number;
  onChangeTreeBase?: (base: TreeBaseStyle) => void;
  onChangeTreeVariant?: (variant: TreeVariant) => void;
  onChangeSkyTheme?: (sky: SkyTheme) => void;
  onChangeGroundTheme?: (ground: GroundTheme) => void;
  onChangeBloomStrength?: (value: number) => void;
  onChangeMountainMist?: (value: number) => void;
  christmasEveLit: boolean;
  whisperVerse: WhisperVerseData | null;
  onToggleMute: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onLockApp: () => void;
  demoActive: boolean;
  onStartDemo: () => void;
  onReplayDemo: () => void;
  onApplyDemo: () => void;
  onExitDemo: () => void;
  soundMuted: boolean;
  canUndo: boolean;
  canRedo: boolean;
  placementModeActive: boolean;
  onCancelPlacement: () => void;
  connectionState: PeerConnectionState;
  partnerName: string | null;
  e2eeFingerprint: string | null;
  voiceState?: VoiceState;
  onToggleVoice?: () => void;
  creditsRemaining: number;
  maxCredits: number;
  countdownText: string;
  nextRefreshFormatted: string;
  clockWarningMessage: string | null;
  decorationCount: number;
}

type DockSubmenu = 'none' | 'studio' | 'faith' | 'share' | 'more' | 'themes';

export const FloatingControls: React.FC<FloatingControlsProps> = ({
  mode,
  dockCollapsed,
  idleDim,
  onToggleDock,
  onSwitchMode,
  onOpenCollection,
  onOpenBible,
  onOpenStarMap,
  onOpenArStudio,
  onOpenJournal,
  onOpenSnapshots,
  onOpenSettings,
  onOpenConnect,
  onOpenChurchShare,
  onShareLink,
  onLightTree,
  onCycleLightAnim,
  onCycleLightPattern,
  onFollowTrain,
  onResetCamera,
  treeBaseStyle = 'classic',
  treeVariant = 'nordic_spruce',
  skyTheme = 'evening_pine',
  groundTheme = 'christmas_plaza',
  bloomStrength = 0.03,
  mountainMist = 0.45,
  onChangeTreeBase,
  onChangeTreeVariant,
  onChangeSkyTheme,
  onChangeGroundTheme,
  onChangeBloomStrength,
  onChangeMountainMist,
  whisperVerse,
  onToggleMute,
  onUndo,
  onRedo,
  onLockApp,
  demoActive,
  onStartDemo,
  onReplayDemo,
  onApplyDemo,
  onExitDemo,
  soundMuted,
  canUndo,
  canRedo,
  placementModeActive,
  onCancelPlacement,
  connectionState,
  partnerName,
  e2eeFingerprint,
  voiceState,
  onToggleVoice,
  creditsRemaining,
  maxCredits,
  countdownText,
  nextRefreshFormatted,
  clockWarningMessage,
  decorationCount,
}) => {
  const dimClass = idleDim ? 'opacity-35 hover:opacity-100' : 'opacity-100';
  const [openMenu, setOpenMenu] = useState<DockSubmenu>('none');
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playback, setPlayback] = useState<AudioPlaybackState>(() =>
    audioService.getPlaybackState(),
  );

  useEffect(() => {
    return audioService.subscribePlayback(setPlayback);
  }, []);

  useEffect(() => {
    if (openMenu === 'none' && !playerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu('none');
        setPlayerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openMenu, playerOpen]);

  const toggleMenu = (target: Exclude<DockSubmenu, 'none'>) => {
    setPlayerOpen(false);
    setOpenMenu((curr) => (curr === target ? 'none' : target));
  };

  const runAndClose = (fn?: () => void) => {
    setOpenMenu('none');
    fn?.();
  };

  return (
    <>
      {/* Minimal Top Bar on Desktop/Tablet */}
      <header
        className={`hidden sm:flex fixed top-0 left-0 right-0 z-20 px-4 py-3 flex-wrap items-center justify-between gap-4 pointer-events-none transition-opacity duration-700 ${dimClass}`}
      >
        <div className="pointer-events-auto flex items-center gap-3 bg-[#0B1F15]/88 border border-[#D4B475]/25 rounded-xl px-3.5 py-1.5 max-w-full">
          <span className="w-2 h-2 rounded-full bg-[#A61C24] shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-semibold text-[#F7F1E5] whitespace-nowrap">
            Noel Together
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="Sanctuary mode">
            <button
              type="button"
              onClick={() => onSwitchMode('solo')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'solo'
                  ? 'bg-[#A61C24] text-[#F7F1E5]'
                  : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
              }`}
            >
              Solo
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('together')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'together'
                  ? 'bg-[#A61C24] text-[#F7F1E5]'
                  : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
              }`}
            >
              Together
            </button>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 bg-[#0B1F15]/88 border border-[#D4B475]/25 rounded-xl px-3.5 py-1.5 max-w-full">
          <ConnectionStatus
            mode={mode}
            connectionState={connectionState}
            partnerName={partnerName}
            e2eeFingerprint={e2eeFingerprint}
            voiceState={voiceState}
            onToggleVoice={onToggleVoice}
            creditsRemaining={creditsRemaining}
            maxCredits={maxCredits}
            countdownText={countdownText}
            nextRefreshFormatted={nextRefreshFormatted}
            clockWarningMessage={clockWarningMessage}
            onOpenConnect={onOpenConnect}
          />
        </div>
      </header>

      {/* Scripture Whisper Pill — placed clear of centered Star Topper on both mobile & desktop */}
      {whisperVerse && !demoActive && !placementModeActive && openMenu === 'none' && !playerOpen && (
        <div
          role="status"
          className="fixed bottom-[72px] left-1/2 -translate-x-1/2 sm:bottom-auto sm:top-16 sm:left-4 sm:translate-x-0 z-10 max-w-xs w-[86vw] sm:w-auto pointer-events-none transition-opacity duration-1000"
        >
          <div className="rounded-xl bg-[#0B1F15]/84 border border-[#D4B475]/35 px-3.5 py-2 text-center sm:text-left shadow-lg">
            <p className="font-display italic text-xs sm:text-sm text-[#F7F1E5] leading-snug">
              “{whisperVerse.text}”
            </p>
            <p className="text-[10px] sm:text-[11px] text-[#E5CA94] mt-0.5">— {whisperVerse.reference}</p>
          </div>
        </div>
      )}

      {/* Demo Banner */}
      {demoActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 bg-[#0B1F15]/92 border border-[#D4B475]/50 rounded-full px-3.5 py-1.5 flex items-center gap-2.5 shadow-xl max-w-[94vw] overflow-x-auto no-scrollbar">
          <Wand2 className="w-3.5 h-3.5 text-[#E5CA94] shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium text-[#F7F1E5] whitespace-nowrap">
            Preview ({decorationCount} items)
          </span>
          {mode === 'solo' && (
            <button
              type="button"
              onClick={onApplyDemo}
              className="px-2.5 py-1 rounded-full bg-[#A61C24] hover:bg-[#C4242E] text-[#F7F1E5] text-xs font-semibold whitespace-nowrap"
            >
              Keep
            </button>
          )}
          <button
            type="button"
            onClick={onReplayDemo}
            className="px-2 py-1 rounded-full border border-[#D4B475]/40 text-xs text-[#E5CA94] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Replay</span>
          </button>
          <button
            type="button"
            onClick={onExitDemo}
            className="px-2 py-1 rounded-full text-xs text-[#CFC4B0] hover:text-[#F7F1E5] whitespace-nowrap"
          >
            Exit
          </button>
        </div>
      )}

      {/* Tap-to-place prompt banner */}
      {placementModeActive && !demoActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 bg-[#112A1E] border border-[#D4B475] rounded-xl px-4 py-2 flex items-center gap-3 shadow-lg">
          <Star className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
          <span className="text-xs text-[#F7F1E5]">Tap a branch tip or floor under tree</span>
          <button
            type="button"
            onClick={onCancelPlacement}
            className="text-xs font-medium text-[#D4B475] hover:text-[#E5CA94] px-2 py-1"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Click-away backdrop for open popovers */}
      {(openMenu !== 'none' || playerOpen) && !dockCollapsed && (
        <div
          className="fixed inset-0 z-20"
          aria-hidden="true"
          onClick={() => {
            setOpenMenu('none');
            setPlayerOpen(false);
          }}
        />
      )}

      {/* Compact Mini Music Player Popover */}
      {playerOpen && !dockCollapsed && (
        <div
          className="fixed bottom-20 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto z-30 w-64 rounded-2xl bg-[#0B1F15]/95 border border-[#D4B475]/45 p-3 shadow-2xl text-[#F7F1E5] space-y-2"
          role="region"
          aria-label="Music player"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Disc3
                className={`w-5 h-5 text-[#E5CA94] shrink-0 ${
                  !soundMuted && playback.playing ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '3s' }}
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium truncate text-[#F7F1E5]">
                {playback.trackName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPlayerOpen(false)}
              aria-label="Close mini player"
              className="text-[#CFC4B0] hover:text-[#F7F1E5] p-0.5 shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={playback.hasCustomPlaylist && playback.duration > 0 ? playback.duration : 100}
            step={1}
            value={
              playback.hasCustomPlaylist && playback.duration > 0 ? playback.currentTime : 0
            }
            disabled={!playback.hasCustomPlaylist || playback.duration <= 0}
            onChange={(e) => audioService.seek(Number(e.target.value))}
            aria-label="Music timeline"
            className="w-full h-1.5 accent-[#D4B475] cursor-pointer disabled:opacity-45"
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => audioService.prevTrack()}
              aria-label="Previous track"
              className="w-8 h-8 rounded-lg bg-[#173828] border border-[#D4B475]/30 flex items-center justify-center text-[#E5CA94] hover:text-[#F7F1E5]"
            >
              <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={soundMuted ? 'Unmute music' : 'Mute music'}
              className="flex-1 h-8 rounded-lg bg-[#A61C24] text-[#F7F1E5] text-[11px] font-semibold flex items-center justify-center gap-1.5"
            >
              {soundMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Playing</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => audioService.nextTrack()}
              aria-label="Next track"
              className="w-8 h-8 rounded-lg bg-[#173828] border border-[#D4B475]/30 flex items-center justify-center text-[#E5CA94] hover:text-[#F7F1E5]"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Instagram-Style Submenu Popovers */}
      {openMenu !== 'none' && !dockCollapsed && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,340px)] rounded-2xl bg-[#0B1F15]/96 border border-[#D4B475]/45 p-2.5 shadow-2xl text-[#F7F1E5] space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4B475]">
              {openMenu === 'studio'
                ? 'Tree & Light Studio'
                : openMenu === 'faith'
                  ? 'Devotional & Faith'
                  : openMenu === 'share'
                    ? 'AR & Sharing'
                    : openMenu === 'themes'
                      ? 'Quick Themes (Live)'
                      : 'Room & Settings'}
            </span>
            <button
              type="button"
              onClick={() => setOpenMenu('none')}
              aria-label="Close submenu"
              className="w-6 h-6 rounded-md flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {openMenu === 'studio' && (
              <>
                <button
                  type="button"
                  onClick={onLightTree}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Flame className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Light Colors</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCycleLightAnim?.()}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Wand2 className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Light Motion</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCycleLightPattern?.()}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Star className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Light Pattern</span>
                </button>
                <button
                  type="button"
                  onClick={() => onFollowTrain?.()}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <TrainFront className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Follow Train</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onStartDemo)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Wand2 className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                  <span>Random Demo</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onResetCamera)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <RotateCcw className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Reset View</span>
                </button>
                {(canUndo || canRedo) && (
                  <>
                    <button
                      type="button"
                      onClick={onUndo}
                      disabled={!canUndo}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2 text-xs font-medium border border-[#D4B475]/20 disabled:opacity-40"
                    >
                      <Undo2 className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRedo}
                      disabled={!canRedo}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2 text-xs font-medium border border-[#D4B475]/20 disabled:opacity-40"
                    >
                      <Redo2 className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                      <span>Redo</span>
                    </button>
                  </>
                )}
              </>
            )}

            {openMenu === 'faith' && (
              <>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenBible)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <BookOpen className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Verses &amp; Meaning</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenStarMap)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Compass className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Star Map (25d)</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenJournal)}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <HeartHandshake className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Prayer &amp; Memory Journal</span>
                </button>
              </>
            )}

            {openMenu === 'share' && (
              <>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenArStudio)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Aperture className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>AR Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenSnapshots)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Camera className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Capture Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenChurchShare)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Church className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Church Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onShareLink)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Share2 className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Share Link</span>
                </button>
              </>
            )}

            {openMenu === 'more' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu('none');
                    if (mode === 'solo') {
                      onSwitchMode('together');
                    }
                    onOpenConnect();
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Users className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>{connectionState === 'connected' ? 'Room & Mic' : 'Together Room'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu('none');
                    setPlayerOpen((v) => !v);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  {soundMuted ? (
                    <VolumeX className="w-4 h-4 text-[#CFC4B0]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  )}
                  <span>Music Player</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenMenu('themes')}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Palette className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Themes</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenSettings)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Settings className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onLockApp)}
                  className="flex items-center gap-2 rounded-xl bg-[#112A1E] hover:bg-[#173828] px-3 py-2.5 text-xs font-medium border border-[#D4B475]/20"
                >
                  <Lock className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
                  <span>Lock PIN</span>
                </button>
                {mode === 'together' && (
                  <button
                    type="button"
                    onClick={() => runAndClose(() => onSwitchMode('solo'))}
                    className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-[#0B1F15] hover:bg-[#173828] px-3 py-2 text-xs font-medium border border-[#D4B475]/25 text-[#CFC4B0]"
                  >
                    <span>Switch to Solo Sanctuary</span>
                  </button>
                )}
              </>
            )}

            {openMenu === 'themes' && (
              <div className="col-span-2 space-y-2.5 text-[11px]">
                <div className="space-y-1">
                  <span className="text-[#D4B475] font-semibold">Base Tree</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['classic', 'Classic'],
                        ['feathered', 'Feathered'],
                        ['royal_noble', 'Grand Noble'],
                      ] as [TreeBaseStyle, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeTreeBase?.(id)}
                        className={`py-1.5 px-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap ${
                          treeBaseStyle === id
                            ? 'bg-[#A61C24] border-[#E5CA94] text-[#F7F1E5]'
                            : 'bg-[#112A1E] border-[#D4B475]/20 text-[#CFC4B0]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[#D4B475] font-semibold">Tree Style</span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['nordic_spruce', 'Classic'],
                        ['alpine_fir', 'Blue Spruce'],
                        ['frosted_cedar', 'Frosted'],
                        ['white_snow', 'Ivory'],
                        ['golden_tips', 'Golden'],
                        ['crimson_berry', 'Holly & Gold'],
                      ] as [TreeVariant, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeTreeVariant?.(id)}
                        className={`py-1 px-2 rounded-md border text-[10px] font-medium ${
                          treeVariant === id
                            ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                            : 'bg-[#112A1E] border-[#D4B475]/20 text-[#CFC4B0]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[#D4B475] font-semibold">Sky Mood</span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['evening_pine', 'Evening'],
                        ['midnight_indigo', 'Midnight'],
                        ['golden_sunset', 'Sunset'],
                        ['aurora_borealis', 'Aurora'],
                        ['dawn_rose', 'Dawn'],
                        ['starlit_velvet', 'Velvet'],
                        ['bethlehem_night', 'Bethlehem'],
                      ] as [SkyTheme, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeSkyTheme?.(id)}
                        className={`py-1 px-2 rounded-md border text-[10px] font-medium ${
                          skyTheme === id
                            ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                            : 'bg-[#112A1E] border-[#D4B475]/20 text-[#CFC4B0]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[#D4B475] font-semibold">Ground</span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['christmas_plaza', 'Plaza'],
                        ['snow_meadow', 'Snow'],
                        ['frozen_lake', 'Frozen Lake'],
                        ['starlight_ice', 'Ice'],
                        ['candlelit_village', 'Candle'],
                        ['pine_hills', 'Hills'],
                        ['nativity_courtyard', 'Courtyard'],
                      ] as [GroundTheme, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeGroundTheme?.(id)}
                        className={`py-1 px-2 rounded-md border text-[10px] font-medium ${
                          groundTheme === id
                            ? 'bg-[#D4B475] text-[#0B1F15] border-[#D4B475]'
                            : 'bg-[#112A1E] border-[#D4B475]/20 text-[#CFC4B0]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1 pt-1 border-t border-[#D4B475]/15">
                  <div className="flex items-center justify-between">
                    <span className="text-[#D4B475] font-semibold">Candlelight Bloom</span>
                    <span className="font-mono-tabular text-[10px] text-[#E5CA94]">
                      {Math.round(bloomStrength * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.4}
                    step={0.01}
                    value={bloomStrength}
                    onChange={(e) => onChangeBloomStrength?.(Number(e.target.value))}
                    aria-label="Candlelight Bloom"
                    className="w-full accent-[#A61C24] cursor-pointer"
                  />
                </div>

                <div className="space-y-1 pt-1 border-t border-[#D4B475]/15">
                  <div className="flex items-center justify-between">
                    <span className="text-[#D4B475] font-semibold">Mountain Mist</span>
                    <span className="font-mono-tabular text-[10px] text-[#E5CA94]">
                      {Math.round(mountainMist * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={mountainMist}
                    onChange={(e) => onChangeMountainMist?.(Number(e.target.value))}
                    aria-label="Mountain Mist"
                    className="w-full accent-[#D4B475] cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Left-Side Snowflake Hide/Show Toggle */}
      <button
        type="button"
        onClick={() => {
          setOpenMenu('none');
          setPlayerOpen(false);
          onToggleDock();
        }}
        className={`fixed bottom-3 left-2.5 sm:left-4 z-30 w-10 h-10 rounded-full bg-[#0B1F15]/92 border border-[#D4B475]/45 text-[#E5CA94] hover:text-[#F7F1E5] hover:border-[#D4B475] shadow-xl flex items-center justify-center transition-all duration-500 ${dimClass}`}
        aria-expanded={!dockCollapsed}
        aria-label={dockCollapsed ? 'Show tree controls' : 'Hide tree controls'}
        title={dockCollapsed ? 'Show Controls' : 'Hide Controls'}
      >
        <Snowflake
          className={`w-4 h-4 transition-transform duration-300 ${dockCollapsed ? 'rotate-45 opacity-80' : 'rotate-0'}`}
          aria-hidden="true"
        />
      </button>

      {/* Instagram-Style Fixed 5-Tab Bottom Bar (No Horizontal Slider) */}
      <nav
        aria-label="Primary navigation"
        className={`fixed bottom-2.5 sm:bottom-3 left-14 right-2.5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 sm:w-[440px] transition-all duration-500 ${dimClass} ${
          dockCollapsed ? 'translate-y-24 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="bg-[#0B1F15]/94 border border-[#D4B475]/35 rounded-2xl px-1.5 py-1.5 shadow-2xl grid grid-cols-5 gap-1 items-center">
          <button
            type="button"
            onClick={() => runAndClose(onOpenCollection)}
            className="h-11 rounded-xl bg-[#A61C24] text-[#F7F1E5] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold hover:bg-[#C4242E] transition-colors"
            aria-label="Decorate tree"
          >
            <Plus className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
            <span>Decorate</span>
          </button>

          <button
            type="button"
            onClick={() => toggleMenu('studio')}
            className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              openMenu === 'studio'
                ? 'bg-[#173828] text-[#E5CA94] border border-[#D4B475]/45'
                : 'text-[#F7F1E5] hover:bg-[#173828]/70'
            }`}
            aria-expanded={openMenu === 'studio'}
          >
            <Wand2 className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
            <span>Studio</span>
          </button>

          <button
            type="button"
            onClick={() => toggleMenu('faith')}
            className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              openMenu === 'faith'
                ? 'bg-[#173828] text-[#E5CA94] border border-[#D4B475]/45'
                : 'text-[#F7F1E5] hover:bg-[#173828]/70'
            }`}
            aria-expanded={openMenu === 'faith'}
          >
            <BookOpen className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
            <span>Faith</span>
          </button>

          <button
            type="button"
            onClick={() => toggleMenu('share')}
            className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              openMenu === 'share'
                ? 'bg-[#173828] text-[#E5CA94] border border-[#D4B475]/45'
                : 'text-[#F7F1E5] hover:bg-[#173828]/70'
            }`}
            aria-expanded={openMenu === 'share'}
          >
            <Camera className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
            <span>Share</span>
          </button>

          {connectionState === 'connected' && onToggleVoice ? (
            <div className="h-11 rounded-xl flex items-center justify-center gap-1">
              <button
                type="button"
                onClick={onToggleVoice}
                aria-label={voiceState?.active && !voiceState?.muted ? 'Mute mic' : 'Enable mic'}
                className={`flex-1 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  voiceState?.active && !voiceState?.muted
                    ? 'bg-[#A61C24] text-[#F7F1E5]'
                    : 'text-[#E5CA94] hover:bg-[#173828]/70'
                }`}
              >
                {voiceState?.active && !voiceState?.muted ? (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Mic</span>
              </button>
              <button
                type="button"
                onClick={() => toggleMenu('more')}
                aria-label="More options"
                className={`w-7 h-11 rounded-xl flex items-center justify-center ${
                  openMenu === 'more' ? 'bg-[#173828] text-[#E5CA94]' : 'text-[#CFC4B0]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => toggleMenu('more')}
              className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                openMenu === 'more'
                  ? 'bg-[#173828] text-[#E5CA94] border border-[#D4B475]/45'
                  : 'text-[#F7F1E5] hover:bg-[#173828]/70'
              }`}
              aria-expanded={openMenu === 'more'}
            >
              {mode === 'together' ? (
                <Users className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              ) : (
                <SlidersHorizontal className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              )}
              <span>{mode === 'together' ? 'Room' : 'More'}</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
};
