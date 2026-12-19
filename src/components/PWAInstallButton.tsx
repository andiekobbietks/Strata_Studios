import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'compact';
}

export function PWAInstallButton({ variant = 'hero' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={install}
        className={
          variant === 'hero'
            ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold text-white bg-white/10 border border-white/25 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-[36px] px-3 py-2 text-xs font-semibold text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-ios-install-btn"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'hero'
              ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs font-semibold text-white bg-white/10 border border-white/25 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap shrink-0'
              : 'inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-[36px] px-3 py-2 text-xs font-semibold text-[#11181C] bg-[#F2F4F6] hover:bg-[#E4E8EC] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Share className="w-3.5 h-3.5" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px] md:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-t-3xl md:rounded-xl bg-white p-6 pb-8 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1.5 bg-[#D1D7DD] rounded-full mx-auto mb-4 md:hidden" aria-hidden="true" />
              <div className="flex items-start justify-between gap-3">
                <h3 id="ios-install-title" className="text-base font-bold text-[#11181C]">
                  Install Strata Studio on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-md text-[#5A6570] hover:bg-[#F2F4F6]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#4B5563] leading-relaxed list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[#11181C]">Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#11181C]">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-[#11181C]">Add</strong> to launch Strata offline in standalone mode.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-[#11181C] text-sm font-semibold text-white hover:bg-[#243038] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
