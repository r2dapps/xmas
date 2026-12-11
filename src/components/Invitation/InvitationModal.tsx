import React, { useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Crown,
  Flame,
  Gift,
  Lock,
  Mic,
  MicOff,
  Radio,
  Share2,
  ShieldCheck,
  Snowflake,
  Star,
  TreePine,
  UserX,
  X,
} from 'lucide-react';
import {
  HolidayAvatarIcon,
  PeerConnectionState,
  RoomMember,
  VoiceState,
} from '../../services/webrtcService';

function renderMemberAvatar(avatar: HolidayAvatarIcon) {
  switch (avatar) {
    case 'tree':
      return <TreePine className="w-4 h-4 text-[#6ee7b7]" aria-hidden="true" />;
    case 'star':
      return <Star className="w-4 h-4 text-[#E5CA94]" aria-hidden="true" />;
    case 'snow':
      return <Snowflake className="w-4 h-4 text-[#bae6fd]" aria-hidden="true" />;
    case 'gift':
      return <Gift className="w-4 h-4 text-[#fca5a5]" aria-hidden="true" />;
    case 'bell':
      return <Bell className="w-4 h-4 text-[#fde68a]" aria-hidden="true" />;
    case 'candle':
      return <Flame className="w-4 h-4 text-[#fdba74]" aria-hidden="true" />;
  }
}

interface InvitationModalProps {
  isOpen: boolean;
  participantId: string;
  participantName: string;
  roomTitle: string;
  connectionState: PeerConnectionState;
  statusDetail: string | null;
  e2eeFingerprint: string | null;
  partnerName: string | null;
  roomCode: string | null;
  members: RoomMember[];
  isRoomAdmin: boolean;
  voiceState: VoiceState;
  onHostRoom: (senderName: string) => Promise<string>;
  onJoinRoom: (code: string, senderName: string) => Promise<void>;
  onToggleVoice: () => Promise<void>;
  onAdminMuteMember: (memberId: string, muted: boolean) => void;
  onAdminKickMember: (memberId: string) => void;
  onCreateOffer: (args: {
    senderId: string;
    senderName: string;
    roomTitle: string;
  }) => Promise<string>;
  onAcceptOffer: (
    offerCode: string,
    args: { senderId: string; senderName: string },
  ) => Promise<{ answerCode: string; partnerName: string; fingerprint: string }>;
  onAcceptAnswer: (answerCode: string) => Promise<{ partnerName: string; fingerprint: string }>;
  onDisconnect: () => void;
  onClose: () => void;
}

export const InvitationModal: React.FC<InvitationModalProps> = ({
  isOpen,
  participantId,
  participantName,
  roomTitle,
  connectionState,
  statusDetail,
  e2eeFingerprint,
  partnerName,
  roomCode,
  members,
  isRoomAdmin,
  voiceState,
  onHostRoom,
  onJoinRoom,
  onToggleVoice,
  onAdminMuteMember,
  onAdminKickMember,
  onCreateOffer,
  onAcceptOffer,
  onAcceptAnswer,
  onDisconnect,
  onClose,
}) => {
  const [roleTab, setRoleTab] = useState<'invite' | 'join'>('invite');
  const [showManualFallback, setShowManualFallback] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [offerCode, setOfferCode] = useState('');
  const [pastedOffer, setPastedOffer] = useState('');
  const [answerCode, setAnswerCode] = useState('');
  const [pastedAnswer, setPastedAnswer] = useState('');
  const [copiedField, setCopiedField] = useState<'room' | 'link' | 'offer' | 'answer' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const shareUrl = roomCode
    ? `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomCode)}`
    : '';

  const copyText = async (text: string, field: 'room' | 'link' | 'offer' | 'answer') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setError('Clipboard access was denied. Please select and copy the code manually.');
    }
  };

  const handleHostRoom = async () => {
    setError(null);
    setBusy(true);
    try {
      await onHostRoom(participantName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    setError(null);
    setBusy(true);
    try {
      await onJoinRoom(joinCodeInput, participantName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateInvite = async () => {
    setError(null);
    setBusy(true);
    try {
      const code = await onCreateOffer({
        senderId: participantId,
        senderName: participantName,
        roomTitle,
      });
      setOfferCode(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invitation code.');
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptOffer = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await onAcceptOffer(pastedOffer, {
        senderId: participantId,
        senderName: participantName,
      });
      setAnswerCode(res.answerCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept invitation code.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePairing = async () => {
    setError(null);
    setBusy(true);
    try {
      await onAcceptAnswer(pastedAnswer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete pairing.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="webrtc-pairing-title"
    >
      <div className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto bg-[#0F261A] border border-[#D4B475]/40 rounded-t-3xl sm:rounded-2xl p-6 text-[#F7F1E5] shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#D4B475]/20">
          <div>
            <h2 id="webrtc-pairing-title" className="font-display text-2xl font-semibold">
              Pair Partner
            </h2>
            <p className="text-[11px] text-[#CFC4B0] mt-0.5">
              Direct P2P WebRTC · DTLS encrypted (ECDH E2EE in Manual mode)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[#CFC4B0] hover:text-[#F7F1E5]"
            aria-label="Close partner pairing dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {connectionState === 'connected' ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-[#173828] border border-[#D4B475]/40 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#E5CA94]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Connected with {partnerName || 'Partner'}</span>
                </div>
                {roomCode && (
                  <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-[#0B1F15] border border-[#D4B475]/30 text-[#E5CA94]">
                    Room {roomCode}
                  </span>
                )}
              </div>
              {e2eeFingerprint && (
                <p className="text-xs text-[#CFC4B0] font-mono-tabular">
                  Safety Fingerprint: {e2eeFingerprint}
                </p>
              )}
              {voiceState.detail && (
                <p className="text-xs text-[#CFC4B0]">{voiceState.detail}</p>
              )}
            </div>

            {members.length > 0 && (
              <div className="rounded-xl bg-[#0B1F15]/85 border border-[#D4B475]/25 p-3.5 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4B475]">
                  Room Members ({members.length})
                </p>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#112A1E] border border-[#D4B475]/20 px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#173828] border border-[#D4B475]/35 flex items-center justify-center shrink-0">
                          {renderMemberAvatar(m.avatar)}
                        </span>
                        <span className="text-xs font-medium text-[#F7F1E5] truncate">
                          {m.name}
                        </span>
                        {m.isAdmin && (
                          <Crown
                            className="w-3.5 h-3.5 text-[#E5CA94] shrink-0"
                            aria-label="Room Host"
                          />
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isRoomAdmin && !m.isAdmin ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onAdminMuteMember(m.id, !m.micMuted)}
                              aria-label={m.micMuted ? `Unmute ${m.name}` : `Mute ${m.name}`}
                              title={m.micMuted ? `Unmute ${m.name}` : `Mute ${m.name}`}
                              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                                m.micMuted
                                  ? 'bg-[#0B1F15] border-[#D4B475]/25 text-[#CFC4B0]'
                                  : 'bg-[#173828] border-[#D4B475]/45 text-[#E5CA94]'
                              }`}
                            >
                              {m.micMuted ? (
                                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdminKickMember(m.id)}
                              aria-label={`Remove ${m.name}`}
                              title={`Remove ${m.name}`}
                              className="w-8 h-8 rounded-lg border border-[#A61C24]/50 bg-[#A61C24]/25 text-[#fca5a5] hover:bg-[#A61C24] hover:text-[#F7F1E5] flex items-center justify-center transition-colors"
                            >
                              <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <span
                            className="w-7 h-7 rounded-lg bg-[#0B1F15]/70 flex items-center justify-center text-[#CFC4B0]"
                            title={m.micMuted ? 'Mic muted' : 'Mic live'}
                          >
                            {m.micMuted ? (
                              <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Mic className="w-3.5 h-3.5 text-[#E5CA94]" aria-hidden="true" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void onToggleVoice()}
                className={`min-h-[44px] px-4 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 ${
                  voiceState.active && !voiceState.muted
                    ? 'bg-[#A61C24] border-[#E5CA94]/50 text-[#F7F1E5]'
                    : 'bg-[#173828] border-[#D4B475]/45 text-[#F7F1E5]'
                }`}
              >
                {voiceState.active && !voiceState.muted ? (
                  <>
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>Mic Live (Mute)</span>
                  </>
                ) : (
                  <>
                    <MicOff className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                    <span>{voiceState.active ? 'Mic Muted (Unmute)' : 'Enable Voice Chat'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="min-h-[44px] px-4 rounded-lg border border-[#D4B475]/35 text-xs text-[#CFC4B0] hover:text-[#F7F1E5]"
              >
                Disconnect
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold"
              >
                Return to Shared Tree
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-2 gap-2 bg-[#0B1F15] p-1 rounded-xl border border-[#D4B475]/25">
              <button
                type="button"
                onClick={() => setRoleTab('invite')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  roleTab === 'invite'
                    ? 'bg-[#D4B475] text-[#0B1F15]'
                    : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
                }`}
              >
                Host Room
              </button>
              <button
                type="button"
                onClick={() => setRoleTab('join')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  roleTab === 'join'
                    ? 'bg-[#D4B475] text-[#0B1F15]'
                    : 'text-[#CFC4B0] hover:text-[#F7F1E5]'
                }`}
              >
                Join Room
              </button>
            </div>

            {roleTab === 'invite' ? (
              <div className="rounded-xl bg-[#0B1F15]/80 border border-[#D4B475]/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#E5CA94]">Quick 5-Character Room Code</p>
                    <p className="text-[11px] text-[#CFC4B0]">
                      Works across different Wi-Fis, hotspots, and same-network Wi-Fi with live voice chat.
                    </p>
                  </div>
                  <Radio className="w-4 h-4 text-[#D4B475] shrink-0" aria-hidden="true" />
                </div>

                {!roomCode ? (
                  <button
                    type="button"
                    onClick={() => void handleHostRoom()}
                    disabled={busy}
                    className="w-full min-h-[44px] rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold disabled:opacity-50"
                  >
                    {busy ? 'Opening Room...' : 'Create 5-Character Room Code'}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-[#112A1E] border border-[#D4B475]/40 px-4 py-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#CFC4B0]">
                          Share this code with your partner
                        </p>
                        <p className="font-mono-tabular text-2xl font-bold tracking-[0.25em] text-[#E5CA94] mt-0.5">
                          {roomCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyText(roomCode, 'room')}
                        className="min-h-[40px] px-3 rounded-lg border border-[#D4B475]/40 text-xs text-[#E5CA94] inline-flex items-center gap-1.5"
                      >
                        {copiedField === 'room' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void copyText(shareUrl, 'link')}
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#173828] border border-[#D4B475]/45 text-xs font-medium text-[#F7F1E5] inline-flex items-center justify-center gap-1.5"
                      >
                        {copiedField === 'link' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#E5CA94]" aria-hidden="true" />
                            <span>Invite Link Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#D4B475]" aria-hidden="true" />
                            <span>Copy Shareable Link</span>
                          </>
                        )}
                      </button>
                      {typeof navigator !== 'undefined' && 'share' in navigator && (
                        <button
                          type="button"
                          onClick={() => {
                            void navigator
                              .share({
                                title: 'Noel Together — Join My Christmas Tree',
                                text: `Join our shared 3D Christmas tree (Room ${roomCode})`,
                                url: shareUrl,
                              })
                              .catch(() => {});
                          }}
                          className="min-h-[40px] px-3.5 rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Share</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-[#0B1F15]/80 border border-[#D4B475]/30 p-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[#E5CA94]">Enter Partner&apos;s 5-Character Code</p>
                  <p className="text-[11px] text-[#CFC4B0]">
                    Connects automatically over different Wi-Fis, mobile hotspots, or local Wi-Fi.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. K7M4P"
                    className="flex-1 min-h-[44px] rounded-lg bg-[#112A1E] border border-[#D4B475]/35 px-3 font-mono-tabular text-base tracking-[0.2em] text-[#F7F1E5] uppercase focus:outline-none focus:border-[#E5CA94]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleJoinRoom()}
                    disabled={busy || joinCodeInput.trim().length < 4}
                    className="min-h-[44px] px-5 rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold disabled:opacity-45"
                  >
                    {busy ? 'Joining...' : 'Join Room'}
                  </button>
                </div>
              </div>
            )}

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowManualFallback((v) => !v)}
                className="text-[11px] text-[#CFC4B0] hover:text-[#E5CA94] underline underline-offset-4"
              >
                {showManualFallback
                  ? 'Hide Manual Offline Pairing Code (NOEL1)'
                  : 'Use Manual Offline Pairing Code (NOEL1) instead'}
              </button>
            </div>

            {showManualFallback && (
              <div className="space-y-4 pt-3 border-t border-[#D4B475]/15">
                <div className="grid grid-cols-2 gap-2 bg-[#0B1F15] p-1 rounded-xl border border-[#D4B475]/25">
                  <button
                    type="button"
                    onClick={() => {
                      setRoleTab('invite');
                      setError(null);
                    }}
                    className={`min-h-[42px] rounded-lg text-xs font-medium transition-colors ${
                      roleTab === 'invite'
                        ? 'bg-[#D4B475] text-[#0B1F15] font-semibold'
                        : 'text-[#CFC4B0]'
                    }`}
                  >
                    1. Send Invitation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleTab('join');
                      setError(null);
                    }}
                    className={`min-h-[42px] rounded-lg text-xs font-medium transition-colors ${
                      roleTab === 'join'
                        ? 'bg-[#D4B475] text-[#0B1F15] font-semibold'
                        : 'text-[#CFC4B0]'
                    }`}
                  >
                    2. Paste Invitation
                  </button>
                </div>

            {roleTab === 'invite' ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleGenerateInvite}
                    disabled={busy}
                    className="w-full min-h-[44px] rounded-lg bg-[#A61C24] text-[#F7F1E5] text-xs font-semibold hover:bg-[#C4242E] disabled:opacity-60"
                  >
                    {busy ? 'Creating Code…' : '1. Generate Invitation Code'}
                  </button>
                </div>

                {offerCode && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="webrtc-offer-out" className="text-xs font-medium text-[#D4B475]">
                        Your Invitation Code
                      </label>
                      <button
                        type="button"
                        onClick={() => copyText(offerCode, 'offer')}
                        className="inline-flex items-center gap-1 text-xs text-[#E5CA94] hover:text-[#F7F1E5] py-1 px-2"
                      >
                        {copiedField === 'offer' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      id="webrtc-offer-out"
                      readOnly
                      rows={3}
                      value={offerCode}
                      className="w-full rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 p-2.5 text-[11px] font-mono-tabular text-[#CFC4B0]"
                    />
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-[#D4B475]/15">
                  <label htmlFor="webrtc-answer-in" className="block text-xs font-medium text-[#D4B475]">
                    Step 2: Paste your partner&apos;s Reply Code
                  </label>
                  <textarea
                    id="webrtc-answer-in"
                    rows={3}
                    value={pastedAnswer}
                    onChange={(e) => setPastedAnswer(e.target.value)}
                    placeholder="Paste the NOEL1:... reply code sent back by your partner"
                    className="w-full rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 p-2.5 text-[11px] font-mono-tabular text-[#F7F1E5] placeholder:text-[#CFC4B0]/45"
                  />
                  <button
                    type="button"
                    onClick={handleCompletePairing}
                    disabled={busy || !pastedAnswer.trim()}
                    className="w-full min-h-[44px] rounded-lg border border-[#D4B475] bg-[#173828] text-[#F7F1E5] text-xs font-semibold disabled:opacity-45"
                  >
                    Complete Connection
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="webrtc-offer-in" className="block text-xs font-medium text-[#D4B475]">
                    Step 1: Paste your partner&apos;s Invitation Code
                  </label>
                  <textarea
                    id="webrtc-offer-in"
                    rows={3}
                    value={pastedOffer}
                    onChange={(e) => setPastedOffer(e.target.value)}
                    placeholder="Paste the NOEL1:... invitation code here"
                    className="w-full rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 p-2.5 text-[11px] font-mono-tabular text-[#F7F1E5] placeholder:text-[#CFC4B0]/45"
                  />
                  <button
                    type="button"
                    onClick={handleAcceptOffer}
                    disabled={busy || !pastedOffer.trim()}
                    className="w-full min-h-[44px] rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold disabled:opacity-45"
                  >
                    {busy ? 'Creating Reply Code…' : 'Accept & Create Reply Code'}
                  </button>
                </div>

                {answerCode && (
                  <div className="space-y-2 pt-2 border-t border-[#D4B475]/15">
                    <div className="flex items-center justify-between">
                      <label htmlFor="webrtc-answer-out" className="text-xs font-medium text-[#D4B475]">
                        Step 2: Send this Reply Code back
                      </label>
                      <button
                        type="button"
                        onClick={() => copyText(answerCode, 'answer')}
                        className="inline-flex items-center gap-1 text-xs text-[#E5CA94] hover:text-[#F7F1E5] py-1 px-2"
                      >
                        {copiedField === 'answer' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy Reply</span>
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      id="webrtc-answer-out"
                      readOnly
                      rows={3}
                      value={answerCode}
                      className="w-full rounded-lg bg-[#0B1F15] border border-[#D4B475]/30 p-2.5 text-[11px] font-mono-tabular text-[#CFC4B0]"
                    />
                  </div>
                )}
              </div>
            )}
              </div>
            )}

            {(error || statusDetail) && (
              <p role="alert" className="text-xs text-[#E5CA94] bg-[#0B1F15] border border-[#D4B475]/40 rounded-lg px-3 py-2">
                {error || statusDetail}
              </p>
            )}

            <div className="pt-3 border-t border-[#D4B475]/15 flex items-center gap-2 text-[11px] text-[#CFC4B0]/80">
              <Lock className="w-3.5 h-3.5 text-[#D4B475] shrink-0" aria-hidden="true" />
              <span>Uses direct P2P WebRTC with STUN (plus optional TURN relay via VITE_TURN_URLS for strict firewalls).</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
