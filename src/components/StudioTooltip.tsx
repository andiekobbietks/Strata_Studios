import type { ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

export function StudioTooltipProvider({ children }: { children: ReactNode }) {
  return (
    <Tooltip.Provider delayDuration={220} skipDelayDuration={120}>
      {children}
    </Tooltip.Provider>
  );
}

interface StudioTooltipProps {
  label: string;
  hint?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  disabled?: boolean;
  children: ReactNode;
}

export function StudioTooltip({
  label,
  hint,
  side = 'top',
  align = 'center',
  sideOffset = 6,
  disabled = false,
  children,
}: StudioTooltipProps) {
  if (disabled) {
    return <>{children}</>;
  }

  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={10}
          className="z-50 max-w-[240px] rounded-md bg-[#11181C] px-2.5 py-1.5 text-left text-white shadow-md select-none will-change-[transform,opacity]"
        >
          <div className="text-[11px] font-medium leading-snug text-white">
            {label}
          </div>
          {hint && (
            <div className="mt-0.5 text-[10px] font-mono leading-snug text-[#CBD2D9]">
              {hint}
            </div>
          )}
          <Tooltip.Arrow className="fill-[#11181C]" width={10} height={5} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
