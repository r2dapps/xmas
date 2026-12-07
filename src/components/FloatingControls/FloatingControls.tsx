import React, { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Church,
  Compass,
  Disc3,
  Flame,
  HeartHandshake,
  Lock,
  Mic,
  MicOff,
  Plus,
  Redo2,
  Settings,
  Share2,
  SkipBack,
  SkipForward,
  Snowflake,
  Star,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppMode, VerseLanguage } from '../../types/christmas';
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
  christmasEveLit,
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
  const navRef = useRef<HTMLElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playback, setPlayback] = useState<AudioPlaybackState>(() =>
    audioService.getPlaybackState(),
  );

  useEffect(() => {
    return audioService.subscribePlayback(setPlayback);
  }, []);

  const syncScrollMetrics = () => {
    const el = navRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(maxScroll - el.scrollLeft > 8);
  };

  useEffect(() => {
    syncScrollMetrics();
    window.addEventListener('resize', syncScrollMetrics);
    return () => window.removeEventListener('resize', syncScrollMetrics);
  }, [mode, dockCollapsed]);

  const nudgeScroll = (delta: number) => {
    const el = navRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <>
      {/* Minimal Top Bar on Desktop/Tablet (Hidden on mobile for full-screen tree view) */}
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
          <span className="text-xs text-[#CFC4B0] tabular-nums whitespace-nowrap">
            · {decorationCount} {decorationCount === 1 ? 'item' : 'items'}
          </span>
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

      {/* Soft Whispered Scripture Line (pointer-events-none, seated cleanly above the Star topper) */}
      {whisperVerse && !demoActive && !placementModeActive && (
        <div
          aria-live="polite"
          className="fixed top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-10 w-[min(90vw,440px)] text-center pointer-events-none transition-opacity duration-1000 px-3"
        >
          <p
            className={`${
              whisperVerse.language === 'te' ? 'font-telugu text-sm sm:text-base' : 'font-display italic text-sm sm:text-lg'
            } text-[#F7F1E5]/95 leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]`}
          >
            “{whisperVerse.text}”
          </p>
          <span className="block text-[11px] text-[#E5CA94] mt-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            {whisperVerse.reference}
          </span>
        </div>
      )}

      {/* Cascade Auto-Decorate Demo Floating Controls */}
      {demoActive && (
        <div
          role="region"
          aria-label="Auto-decorate demo controls"
          className="fixed top-3 sm:top-16 left-2.5 sm:left-4 z-20 bg-[#112A1E]/95 border border-[#D4B475] rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-xl max-w-[94vw]"
        >
          <Snowflake className="w-3.5 h-3.5 text-[#E5CA94] shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium text-[#F7F1E5] whitespace-nowrap">Demo</span>
          {mode === 'solo' && (
            <button
              type="button"
              onClick={onApplyDemo}
              className="px-2.5 py-1 rounded-md bg-[#A61C24] hover:bg-[#C4242E] text-[#F7F1E5] text-xs font-semibold whitespace-nowrap"
            >
              Keep Design
            </button>
          )}
          <button
            type="button"
            onClick={onReplayDemo}
            className="px-2.5 py-1 rounded-md bg-[#D4B475] hover:bg-[#E5CA94] text-[#0B1F15] text-xs font-semibold whitespace-nowrap"
          >
            Replay
          </button>
          <button
            type="button"
            onClick={onExitDemo}
            className="px-2 py-1 rounded-md text-xs text-[#CFC4B0] hover:text-[#F7F1E5] whitespace-nowrap"
          >
            Exit
          </button>
        </div>
      )}

      {/* Tap-to-place prompt banner when placing manually on tree */}
      {placementModeActive && !demoActive && (
        <div className="fixed top-3 sm:top-16 left-1/2 -translate-x-1/2 z-20 bg-[#112A1E] border border-[#D4B475] rounded-xl px-4 py-2 flex items-center gap-3 shadow-lg">
          <Star className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
          <span className="text-xs text-[#F7F1E5]">
            Tap a branch tip or floor under tree
          </span>
          <button
            type="button"
            onClick={onCancelPlacement}
            className="text-xs font-medium text-[#D4B475] hover:text-[#E5CA94] px-2 py-1"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Compact Mini Music Player Popover above Speaker Icon */}
      {playerOpen && !dockCollapsed && (
        <div
          className="fixed bottom-16 right-3 sm:right-6 z-30 w-64 rounded-2xl bg-[#0B1F15]/95 border border-[#D4B475]/45 p-3 shadow-2xl text-[#F7F1E5] space-y-2"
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

      {/* Left-Side Small Snowflake Hide/Show Toggle (Clear of base gifts under the tree!) */}
      <button
        type="button"
        onClick={onToggleDock}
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

      {/* Collapsible Touch Horizontal Scroll Bottom Dock */}
      <div
        className={`fixed bottom-2.5 sm:bottom-3 left-14 right-2.5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 flex flex-col items-center pointer-events-none transition-all duration-500 ${dimClass} ${
          dockCollapsed ? 'translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
        }`}
        style={{
          maxWidth: 'min(calc(100vw - 68px), 1180px)',
        }}
      >
        <div className="pointer-events-auto relative w-full bg-[#0B1F15]/92 border border-[#D4B475]/35 rounded-2xl px-1.5 sm:px-2 py-1.5 shadow-2xl flex items-center">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => nudgeScroll(-160)}
              className="sm:hidden shrink-0 w-6 h-8 mr-0.5 rounded-lg bg-[#112A1E]/95 text-[#E5CA94] flex items-center justify-center border border-[#D4B475]/25"
              aria-label="Scroll tools left"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <nav
            ref={navRef}
            onScroll={syncScrollMetrics}
            aria-label="Tree decoration toolbar"
            className="no-scrollbar flex-1 flex items-center gap-1 overflow-x-auto touch-pan-x snap-x snap-proximity scroll-smooth"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {/* Mobile-only clean non-overlapping mode toggle inside slider */}
            <div
              className="sm:hidden flex items-center bg-[#112A1E] border border-[#D4B475]/25 rounded-xl p-0.5 shrink-0"
              role="group"
              aria-label="Sanctuary mode switcher"
            >
              <button
                type="button"
                onClick={() => onSwitchMode('solo')}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                  mode === 'solo' ? 'bg-[#A61C24] text-[#F7F1E5]' : 'text-[#CFC4B0]'
                }`}
              >
                Solo
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchMode('together');
                  onOpenConnect();
                }}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                  mode === 'together' ? 'bg-[#A61C24] text-[#F7F1E5]' : 'text-[#CFC4B0]'
                }`}
              >
                Together
              </button>
            </div>

            {mode === 'together' && (
              <div className="sm:hidden flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onOpenConnect}
                  aria-label="Room and partner pairing"
                  title="Room & Members"
                  className="h-[38px] px-2.5 rounded-xl bg-[#173828] border border-[#D4B475]/45 text-[#E5CA94] flex items-center gap-1 text-[11px] font-medium whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{connectionState === 'connected' ? 'Room' : 'Pair'}</span>
                </button>
                {connectionState === 'connected' && onToggleVoice && (
                  <button
                    type="button"
                    onClick={onToggleVoice}
                    aria-label={voiceState?.active && !voiceState?.muted ? 'Mute mic' : 'Enable mic'}
                    className={`h-[38px] w-[38px] rounded-xl border flex items-center justify-center ${
                      voiceState?.active && !voiceState?.muted
                        ? 'bg-[#A61C24] border-[#E5CA94]/50 text-[#F7F1E5]'
                        : 'bg-[#173828] border-[#D4B475]/40 text-[#E5CA94]'
                    }`}
                  >
                    {voiceState?.active && !voiceState?.muted ? (
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenCollection}
              className="relative h-[38px] sm:min-h-[42px] px-2.5 sm:px-3 rounded-xl bg-[#A61C24] text-[#F7F1E5] font-semibold text-xs flex items-center gap-1.5 hover:bg-[#C4242E] transition-colors shrink-0 whitespace-nowrap"
              aria-label="Decorate tree"
            >
              <Plus className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
              <span>Decorate</span>
              {mode === 'together' && (
                <span
                  aria-label={`${creditsRemaining} shared credits`}
                  className="ml-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D4B475] text-[#0B1F15] text-[10px] font-bold leading-[16px] text-center tabular-nums"
                >
                  {creditsRemaining}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={demoActive ? onReplayDemo : onStartDemo}
              className={`h-[38px] sm:min-h-[42px] px-2.5 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap ${
                demoActive
                  ? 'bg-[#D4B475] text-[#0B1F15]'
                  : 'text-[#E5CA94] hover:bg-[#173828]'
              }`}
              aria-label="Run cascade auto-decorate demo"
              title="Auto-Decorate Demo"
            >
              <Star className="w-4 h-4" aria-hidden="true" />
              <span>Demo</span>
            </button>

            <button
              type="button"
              onClick={onLightTree}
              className={`h-[38px] sm:min-h-[42px] px-2.5 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap ${
                christmasEveLit
                  ? 'bg-[#D4B475]/20 text-[#E5CA94]'
                  : 'text-[#F7F1E5] hover:bg-[#173828]'
              }`}
              aria-label="Light the tree ceremony"
              title="Light the Tree"
            >
              <Flame className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
              <span className="hidden lg:inline">Light</span>
            </button>

            <button
              type="button"
              onClick={onOpenStarMap}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Bethlehem Star Journey Day Map"
              title="Bethlehem Star Journey Map"
            >
              <Compass className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
              <span className="hidden xl:inline">Star Map</span>
            </button>

            <button
              type="button"
              onClick={onOpenArStudio}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Open WebAR and WebXR Photo Studio"
              title="WebAR & Day Post Studio"
            >
              <Aperture className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />
              <span className="hidden lg:inline">AR Cam</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo || demoActive}
              className="w-[34px] h-[38px] sm:w-[38px] sm:min-h-[42px] rounded-xl text-[#F7F1E5] hover:bg-[#173828] disabled:opacity-35 flex items-center justify-center transition-colors shrink-0"
              aria-label="Undo latest decoration action"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo || demoActive}
              className="w-[34px] h-[38px] sm:w-[38px] sm:min-h-[42px] rounded-xl text-[#F7F1E5] hover:bg-[#173828] disabled:opacity-35 flex items-center justify-center transition-colors shrink-0"
              aria-label="Redo undone decoration action"
              title="Redo"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="w-px h-5 bg-[#D4B475]/20 mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={onOpenJournal}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Open Christmas journal and private chat"
              title="Journal & Chat"
            >
              <HeartHandshake className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span className="hidden md:inline">Journal</span>
            </button>

            <button
              type="button"
              onClick={onOpenBible}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Open Christmas Bible verses"
              title="Scripture"
            >
              <BookOpen className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span className="hidden md:inline">Verses</span>
            </button>

            <button
              type="button"
              onClick={onOpenSnapshots}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Capture JPG snapshot or view keepsakes"
              title="Capture JPG & Keepsakes"
            >
              <Camera className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span className="hidden md:inline">Capture</span>
            </button>

            <button
              type="button"
              onClick={onOpenChurchShare}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Church sharing, QR poster, and Sanctuary mode"
              title="Church Share & Sanctuary"
            >
              <Church className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              <span className="hidden lg:inline">Church</span>
            </button>

            <button
              type="button"
              onClick={onShareLink}
              className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
              aria-label="Share Christmas tree link"
              title="Share App Link"
            >
              <Share2 className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
            </button>

            {mode === 'together' && (
              <button
                type="button"
                onClick={onOpenConnect}
                className="h-[38px] sm:min-h-[42px] px-2.5 rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center gap-1.5 text-xs transition-colors shrink-0 whitespace-nowrap"
                aria-label="Partner connection pairing"
                title="Pair Partner"
              >
                <Users className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                <span className="hidden lg:inline">Connect</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPlayerOpen((v) => !v)}
              className={`w-[34px] h-[38px] sm:w-[38px] sm:min-h-[42px] rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center transition-colors shrink-0 ${
                playerOpen ? 'bg-[#173828] ring-1 ring-[#D4B475]/50' : ''
              }`}
              aria-label="Toggle music player"
              title="Music Player"
            >
              {soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#CFC4B0]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="w-[34px] h-[38px] sm:w-[38px] sm:min-h-[42px] rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center transition-colors shrink-0"
              aria-label="Open settings and backups"
              title="Settings"
            >
              <Settings className="w-4 h-4 text-[#CFC4B0]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onLockApp}
              className="w-[34px] h-[38px] sm:w-[38px] sm:min-h-[42px] rounded-xl text-[#F7F1E5] hover:bg-[#173828] flex items-center justify-center transition-colors shrink-0"
              aria-label="Lock app with PIN"
              title="Lock"
            >
              <Lock className="w-4 h-4 text-[#CFC4B0]" aria-hidden="true" />
            </button>
          </nav>
          {canScrollRight && (
            <button
              type="button"
              onClick={() => nudgeScroll(160)}
              className="sm:hidden shrink-0 w-6 h-8 ml-0.5 rounded-lg bg-[#112A1E]/95 text-[#E5CA94] flex items-center justify-center border border-[#D4B475]/25"
              aria-label="Scroll tools right"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </>
  );
};
