import React, { useRef, useState } from 'react';
import { Delete, Eye, EyeOff, Lock, ShieldCheck, Star } from 'lucide-react';
import { PinAuthRecord } from '../../types/christmas';
import {
  deriveAesKeyFromSecret,
  generateSaltBase64,
  hashPinWithSalt,
} from '../../utils/crypto';

export const DEFAULT_PIN = '0000';

export function isValidFourDigitPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

interface PinLockScreenProps {
  existingAuth: PinAuthRecord | null;
  initialName: string;
  onUnlock: (localKey: CryptoKey, participantName?: string) => void;
  onCreatePin: (record: PinAuthRecord, localKey: CryptoKey, participantName: string) => Promise<void>;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  existingAuth,
  initialName,
  onUnlock,
  onCreatePin,
}) => {
  const isFirstSetup = !existingAuth;
  const [pin, setPin] = useState(isFirstSetup ? DEFAULT_PIN : '');
  const [confirmPin, setConfirmPin] = useState(isFirstSetup ? DEFAULT_PIN : '');
  const [showPin, setShowPin] = useState(false);
  const [activeField, setActiveField] = useState<'pin' | 'confirm'>('pin');
  const [participantName, setParticipantName] = useState(initialName || 'Beloved');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pinInputRef = useRef<HTMLInputElement | null>(null);
  const confirmInputRef = useRef<HTMLInputElement | null>(null);

  const handlePinChange = (raw: string, setter: React.Dispatch<React.SetStateAction<string>>) => {
    setter(raw.replace(/\D/g, '').slice(0, 4));
  };

  const handleKeypadDigit = (digit: string) => {
    setError(null);
    if (isFirstSetup && activeField === 'confirm') {
      setConfirmPin((prev) => (prev.length >= 4 ? digit : `${prev}${digit}`).slice(0, 4));
    } else {
      setPin((prev) => (prev.length >= 4 ? digit : `${prev}${digit}`).slice(0, 4));
    }
  };

  const handleKeypadBackspace = () => {
    setError(null);
    if (isFirstSetup && activeField === 'confirm') {
      setConfirmPin((prev) => prev.slice(0, -1));
    } else {
      setPin((prev) => prev.slice(0, -1));
    }
  };

  const handleKeypadClear = () => {
    setError(null);
    if (isFirstSetup && activeField === 'confirm') {
      setConfirmPin('');
    } else {
      setPin('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidFourDigitPin(pin)) {
      setError('Enter a 4-digit PIN (default 0000).');
      return;
    }

    setBusy(true);
    try {
      if (typeof crypto === 'undefined' || !crypto.subtle) {
        setError('Secure PIN encryption requires HTTPS on this browser.');
        setBusy(false);
        return;
      }
      if (isFirstSetup) {
        if (pin !== confirmPin) {
          setError('PINs do not match.');
          setBusy(false);
          return;
        }
        const trimmedName = participantName.trim();
        if (!trimmedName) {
          setError('Please enter your display name.');
          setBusy(false);
          return;
        }
        const saltBase64 = generateSaltBase64();
        const pinHashBase64 = await hashPinWithSalt(pin, saltBase64);
        const localKey = await deriveAesKeyFromSecret(pin, saltBase64);
        const now = Date.now();
        await onCreatePin(
          {
            id: 'pin_auth',
            saltBase64,
            pinHashBase64,
            createdAt: now,
            updatedAt: now,
          },
          localKey,
          trimmedName,
        );
      } else {
        const candidateHash = await hashPinWithSalt(pin, existingAuth.saltBase64);
        if (candidateHash !== existingAuth.pinHashBase64) {
          setError('Incorrect 4-digit PIN. Please try again.');
          setBusy(false);
          return;
        }
        const localKey = await deriveAesKeyFromSecret(pin, existingAuth.saltBase64);
        onUnlock(localKey);
      }
    } catch {
      setError('Could not verify PIN on this browser.');
    } finally {
      setBusy(false);
    }
  };

  const renderDigitSlots = (
    value: string,
    targetField: 'pin' | 'confirm',
    inputRef: React.RefObject<HTMLInputElement | null>,
  ) => (
    <div
      onClick={() => {
        setActiveField(targetField);
        inputRef.current?.focus();
      }}
      className="grid grid-cols-4 gap-2.5 cursor-text flex-1"
      aria-hidden="true"
    >
      {[0, 1, 2, 3].map((slotIdx) => {
        const ch = value[slotIdx];
        const isFilled = Boolean(ch);
        const isCurrent =
          activeField === targetField && Math.min(3, value.length) === slotIdx;
        return (
          <div
            key={slotIdx}
            className={`h-11 rounded-xl border flex items-center justify-center font-mono-tabular text-xl font-semibold transition-all ${
              isCurrent
                ? 'border-[#E5CA94] bg-[#0B1F15] shadow-[0_0_0_2px_rgba(212,180,117,0.22)] text-[#F7F1E5]'
                : isFilled
                  ? 'border-[#D4B475]/55 bg-[#0B1F15]/95 text-[#F7F1E5]'
                  : 'border-[#D4B475]/25 bg-[#0B1F15]/60 text-[#CFC4B0]/40'
            }`}
          >
            {isFilled ? (
              showPin ? (
                ch
              ) : (
                <Star className="w-4 h-4 text-[#E5CA94] fill-[#E5CA94]" aria-hidden="true" />
              )
            ) : (
              '·'
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-[radial-gradient(circle_at_top,#173828_0%,#0B1F15_62%,#06130C_100%)] text-[#F7F1E5] p-4 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-md border border-[#D4B475]/35 bg-[#112A1E]/95 rounded-3xl p-5 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65)] relative overflow-hidden">
        {/* Top Crimson & Champagne Gold Holiday Ribbon */}
        <div
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#A61C24] via-[#D4B475] to-[#A61C24]"
          aria-hidden="true"
        />

        <div className="flex flex-col items-center text-center mb-4 pt-1">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-[#A61C24] to-[#6E1016] border border-[#E5CA94]/60 flex items-center justify-center text-[#F7F1E5] shadow-lg mb-2.5">
            <Lock className="w-5 h-5" aria-hidden="true" />
            <Star
              className="w-3.5 h-3.5 text-[#E5CA94] fill-[#E5CA94] absolute -top-1.5 -right-1.5 drop-shadow"
              aria-hidden="true"
            />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F1E5] tracking-wide">
            {isFirstSetup ? 'Create Sanctuary PIN' : 'Unlock Noel Together'}
          </h1>
          <p className="mt-0.5 text-xs text-[#CFC4B0]">
            {isFirstSetup
              ? 'Default PIN is 0000 · Tap number pad or type'
              : 'Enter your 4-digit sanctuary PIN'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {isFirstSetup && (
            <div>
              <label
                htmlFor="pin-display-name"
                className="block text-[11px] font-medium text-[#D4B475] mb-1"
              >
                Your Name
              </label>
              <input
                id="pin-display-name"
                type="text"
                maxLength={32}
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                placeholder="e.g. Hannah"
                className="w-full min-h-[40px] rounded-xl bg-[#0B1F15] border border-[#D4B475]/30 px-3.5 py-2 text-sm text-[#F7F1E5] placeholder:text-[#CFC4B0]/50 focus:outline-none focus:border-[#D4B475]"
                required
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="pin-input" className="text-[11px] font-medium text-[#D4B475]">
                4-Digit PIN {isFirstSetup ? '(Default: 0000)' : ''}
              </label>
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] text-[#E5CA94] hover:bg-[#173828] transition-colors"
                aria-label={showPin ? 'Hide PIN digits' : 'Show PIN digits'}
                title={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide PIN</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show PIN</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative">
              {renderDigitSlots(pin, 'pin', pinInputRef)}
              <input
                ref={pinInputRef}
                id="pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]{4}"
                autoComplete={isFirstSetup ? 'new-password' : 'current-password'}
                maxLength={4}
                value={pin}
                onFocus={() => setActiveField('pin')}
                onChange={(e) => handlePinChange(e.target.value, setPin)}
                placeholder="0000"
                className="sr-only"
                aria-label="4-Digit PIN"
                required
              />
            </div>
          </div>

          {isFirstSetup && (
            <div>
              <label
                htmlFor="pin-confirm-input"
                className="block text-[11px] font-medium text-[#D4B475] mb-1"
              >
                Confirm 4-Digit PIN
              </label>
              <div className="relative">
                {renderDigitSlots(confirmPin, 'confirm', confirmInputRef)}
                <input
                  ref={confirmInputRef}
                  id="pin-confirm-input"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  autoComplete="new-password"
                  maxLength={4}
                  value={confirmPin}
                  onFocus={() => setActiveField('confirm')}
                  onChange={(e) => handlePinChange(e.target.value, setConfirmPin)}
                  placeholder="0000"
                  className="sr-only"
                  aria-label="Confirm 4-Digit PIN"
                  required
                />
              </div>
            </div>
          )}

          {/* Classic 3x4 Mobile Phone Number Pad */}
          <div
            className="grid grid-cols-3 gap-2 max-w-[264px] mx-auto pt-1"
            role="group"
            aria-label="Mobile number keypad"
          >
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleKeypadDigit(digit)}
                className="h-10 sm:h-11 rounded-xl bg-[#0B1F15]/85 border border-[#D4B475]/25 hover:border-[#D4B475]/60 text-base font-mono-tabular font-semibold text-[#F7F1E5] active:bg-[#173828] active:scale-[0.97] transition-all"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleKeypadClear}
              className="h-10 sm:h-11 rounded-xl bg-[#0B1F15]/70 border border-[#D4B475]/20 hover:border-[#D4B475]/55 text-xs font-medium text-[#CFC4B0] active:bg-[#173828] transition-all"
              aria-label="Clear PIN digits"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleKeypadDigit('0')}
              className="h-10 sm:h-11 rounded-xl bg-[#0B1F15]/85 border border-[#D4B475]/25 hover:border-[#D4B475]/60 text-base font-mono-tabular font-semibold text-[#F7F1E5] active:bg-[#173828] active:scale-[0.97] transition-all"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleKeypadBackspace}
              className="h-10 sm:h-11 rounded-xl bg-[#0B1F15]/70 border border-[#D4B475]/20 hover:border-[#D4B475]/55 text-xs font-medium text-[#CFC4B0] flex items-center justify-center active:bg-[#173828] transition-all"
              aria-label="Backspace PIN digit"
            >
              <Delete className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs text-[#E5CA94] bg-[#0B1F15] border border-[#D4B475]/45 rounded-xl px-3 py-2 text-center"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-xl bg-[#A61C24] text-[#F7F1E5] font-semibold text-sm hover:bg-[#C4242E] transition-colors shadow-lg disabled:opacity-60"
          >
            {busy ? 'Unlocking…' : isFirstSetup ? 'Save PIN & Enter Sanctuary' : 'Unlock Sanctuary'}
          </button>
        </form>

        <div className="mt-5 pt-3.5 border-t border-[#D4B475]/15 flex items-center justify-center gap-2 text-[11px] text-[#CFC4B0]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#D4B475] shrink-0" aria-hidden="true" />
          <span>Local AES-256 &amp; P2P E2EE · Built for every home &amp; church</span>
        </div>
      </div>
    </main>
  );
};
