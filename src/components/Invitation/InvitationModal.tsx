import React, { useState } from 'react';
import { Check, Copy, Lock, ShieldCheck, X } from 'lucide-react';
import { PeerConnectionState } from '../../services/webrtcService';

interface InvitationModalProps {
  isOpen: boolean;
  participantId: string;
  participantName: string;
  roomTitle: string;
  connectionState: PeerConnectionState;
  statusDetail: string | null;
  e2eeFingerprint: string | null;
  partnerName: string | null;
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
  onCreateOffer,
  onAcceptOffer,
  onAcceptAnswer,
  onDisconnect,
  onClose,
}) => {
  const [roleTab, setRoleTab] = useState<'invite' | 'join'>('invite');
  const [offerCode, setOfferCode] = useState('');
  const [pastedOffer, setPastedOffer] = useState('');
  const [answerCode, setAnswerCode] = useState('');
  const [pastedAnswer, setPastedAnswer] = useState('');
  const [copiedField, setCopiedField] = useState<'offer' | 'answer' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyText = async (text: string, field: 'offer' | 'answer') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setError('Clipboard access was denied. Please select and copy the code manually.');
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
              Direct P2P WebRTC · End-to-end encrypted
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
              <div className="flex items-center gap-2 text-sm font-semibold text-[#E5CA94]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Connected with {partnerName || 'Partner'}</span>
              </div>
              {e2eeFingerprint && (
                <p className="text-xs text-[#CFC4B0] font-mono-tabular">
                  Safety Fingerprint: {e2eeFingerprint}
                </p>
              )}
            </div>
            <div className="flex gap-3">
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

            {(error || statusDetail) && (
              <p role="alert" className="text-xs text-[#E5CA94] bg-[#0B1F15] border border-[#D4B475]/40 rounded-lg px-3 py-2">
                {error || statusDetail}
              </p>
            )}

            <div className="pt-3 border-t border-[#D4B475]/15 flex items-center gap-2 text-[11px] text-[#CFC4B0]/80">
              <Lock className="w-3.5 h-3.5 text-[#D4B475] shrink-0" aria-hidden="true" />
              <span>Uses public STUN; strict NAT networks may require TURN.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
