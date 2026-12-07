import React from 'react';
import { AlertTriangle, Clock, Lock, Mic, MicOff, Wifi, WifiOff } from 'lucide-react';
import { AppMode } from '../../types/christmas';
import { PeerConnectionState, VoiceState } from '../../services/webrtcService';

interface ConnectionStatusProps {
  mode: AppMode;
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
  onOpenConnect: () => void;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  mode,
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
  onOpenConnect,
}) => {
  if (mode === 'solo') {
    return (
      <div className="flex items-center gap-2 text-xs text-[#CFC4B0]">
        <span>Solo Sanctuary</span>
      </div>
    );
  }

  const isConnected = connectionState === 'connected';

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 text-xs">
        <span
          className="inline-flex items-center gap-1.5 text-[#F7F1E5] font-mono-tabular whitespace-nowrap"
          title={`Next decoration refresh: ${nextRefreshFormatted}`}
        >
          <Clock className="w-3.5 h-3.5 text-[#D4B475]" aria-hidden="true" />
          <span>
            {creditsRemaining}/{maxCredits} · {countdownText}
          </span>
          <span className="hidden md:inline text-[#CFC4B0]">· {nextRefreshFormatted}</span>
        </span>

        <span aria-hidden="true" className="text-[#D4B475]/40">
          ·
        </span>

        <button
          type="button"
          onClick={onOpenConnect}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5CA94] hover:text-[#F7F1E5] transition-colors min-h-[32px] sm:min-h-[36px] px-1 whitespace-nowrap"
          aria-label={isConnected ? 'Manage peer connection' : 'Connect with partner'}
        >
          {isConnected ? (
            <>
              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{partnerName || 'Partner'}</span>
              {e2eeFingerprint && <Lock className="w-3 h-3 text-[#D4B475]" aria-hidden="true" />}
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-[#CFC4B0]" aria-hidden="true" />
              <span>Pair Partner</span>
            </>
          )}
        </button>

        {isConnected && onToggleVoice && (
          <button
            type="button"
            onClick={onToggleVoice}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium border transition-colors ${
              voiceState?.active && !voiceState?.muted
                ? 'bg-[#A61C24] border-[#E5CA94]/50 text-[#F7F1E5]'
                : 'bg-[#173828]/80 border-[#D4B475]/35 text-[#E5CA94] hover:text-[#F7F1E5]'
            }`}
            title={
              voiceState?.active
                ? voiceState.muted
                  ? 'Microphone muted (click to unmute)'
                  : 'Voice live (click to mute)'
                : 'Enable voice chat'
            }
            aria-label={voiceState?.active && !voiceState?.muted ? 'Mute microphone' : 'Enable or unmute microphone'}
          >
            {voiceState?.active && !voiceState?.muted ? (
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {voiceState?.active ? (voiceState.muted ? 'Muted' : 'Mic Live') : 'Mic'}
            </span>
          </button>
        )}
      </div>

      {clockWarningMessage && (
        <div
          role="status"
          className="flex items-center gap-1.5 text-[11px] text-[#E5CA94] bg-[#0B1F15]/90 border border-[#D4B475]/40 rounded px-2 py-1"
        >
          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{clockWarningMessage}</span>
        </div>
      )}
    </div>
  );
};
