import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D4B475]/50 bg-[#173828] text-[#E5CA94] text-xs font-medium inline-flex items-center gap-2 hover:border-[#D4B475] transition-colors whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D4B475]/50 bg-[#173828] text-[#E5CA94] text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#112A1E] border border-[#D4B475]/40 p-6 text-[#F7F1E5] shadow-2xl">
              <h3 className="font-display text-xl font-semibold">Install on iPhone / iPad</h3>
              <p className="mt-2 text-xs text-[#CFC4B0] leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                <br />
                2. Choose <strong>Add to Home Screen</strong> to keep Noel Together offline.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[42px] rounded-lg bg-[#D4B475] text-[#0B1F15] text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
