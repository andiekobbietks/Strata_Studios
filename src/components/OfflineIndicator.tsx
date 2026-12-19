import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed bottom-[76px] md:bottom-4 left-4 right-4 md:right-auto z-50 inline-flex items-center justify-center md:justify-start gap-2 rounded-lg border border-[#8A5B0B] bg-[#FFF8EB] px-3.5 py-2 text-xs font-semibold text-[#694303] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — cached studio assets and local saves remain available.</span>
    </div>
  );
}
