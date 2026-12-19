/** Strata Studio design tokens, derived from the self-dogfooded identity pack. */
export const STRATA_TOKENS = {
  color: {
    ink: '#11181C',
    muted: '#5A6570',
    canvas: '#F6F7F8',
    paper: '#FFFFFF',
    line: '#D8DCE0',
    forest: '#1C381D',
    forestHover: '#152B16',
    cream: '#FAF6EE',
    burgundy: '#7D1416',
    villageInk: '#0D1306',
    gold: '#D4B475',
    success: '#187647',
    warning: '#A16207',
    danger: '#B42318',
    neutral: '#667085',
  },
  radius: { small: '6px', medium: '8px', large: '12px' },
  spacing: { unit: 4, touchTarget: 44 },
  typography: {
    display: '"Playfair Display", Georgia, serif',
    sans: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
} as const;

export type StrataStatus = 'verified' | 'unverified' | 'missing' | 'disputed';

export const STATUS_META: Record<StrataStatus, {
  label: string; color: string; background: string; border: string; description: string;
}> = {
  verified: {
    label: 'Verified', color: '#187647', background: '#ECFDF3', border: '#ABEFC6',
    description: 'Evidence is present and has been reviewed against this section’s criteria.',
  },
  unverified: {
    label: 'Unverified', color: '#A16207', background: '#FFFAEB', border: '#FEDF89',
    description: 'Some evidence is present, but the record is incomplete or has not been reviewed.',
  },
  missing: {
    label: 'Missing', color: '#B42318', background: '#FEF3F2', border: '#FECDCA',
    description: 'No supporting evidence has been attached yet.',
  },
  disputed: {
    label: 'Disputed', color: '#667085', background: '#F2F4F7', border: '#D0D5DD',
    description: 'Conflicting information or a question needs human review.',
  },
};
