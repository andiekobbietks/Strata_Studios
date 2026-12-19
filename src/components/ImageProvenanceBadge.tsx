export type ImageProvenanceKind =
  | 'verified-photography'
  | 'generated-mockup'
  | 'mockup'
  | 'unverified-photo'
  | 'unverified-source'
  | 'uploaded-source'
  | 'source-export'
  | 'restored-unverified'
  | 'ai-restored'
  | 'same-as-source';

const BADGE_COPY: Record<ImageProvenanceKind, { label: string; detail: string; className: string }> = {
  'verified-photography': {
    label: 'Verified photography',
    detail: 'Use only when the original/source evidence, creator or custodian, capture context, and rights record have been reviewed and recorded.',
    className: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  },
  'generated-mockup': {
    label: 'Generated mock-up',
    detail: 'The scene definition identifies this asset as a generated blank; it is not verified product photography.',
    className: 'border-violet-200 bg-violet-50 text-violet-800',
  },
  mockup: {
    label: 'Mock-up / composite',
    detail: 'Used as a presentation backplate or composite. The underlying source origin is not verified.',
    className: 'border-slate-300 bg-slate-100 text-slate-800',
  },
  'unverified-photo': {
    label: 'Photography · unverified',
    detail: 'Photographic appearance alone does not authenticate the camera original, creator, date, or licence.',
    className: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  'unverified-source': {
    label: 'Scene image · origin unverified',
    detail: 'The room image may be generated, staged, or licensed stock. No verified camera source is recorded.',
    className: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  'uploaded-source': {
    label: 'Uploaded source · origin unverified',
    detail: 'This file was uploaded during the current session. Its upstream creator and capture provenance have not been verified.',
    className: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  'source-export': {
    label: 'Source document export',
    detail: 'The preloaded source is an Apple Photos PDF export; this does not prove an untouched camera original.',
    className: 'border-sky-200 bg-sky-50 text-sky-900',
  },
  'restored-unverified': {
    label: 'Restored derivative · tool unverified',
    detail: 'A derivative of the source drawing. The repository does not establish which tool produced this preloaded restoration.',
    className: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  'ai-restored': {
    label: 'AI-restored in this session',
    detail: 'The application completed its AI restoration request for this current artwork session.',
    className: 'border-violet-200 bg-violet-50 text-violet-800',
  },
  'same-as-source': {
    label: 'Uploaded source · not restored',
    detail: 'The displayed image is the uploaded source; no restoration has been applied in this session.',
    className: 'border-sky-200 bg-sky-50 text-sky-900',
  },
};

interface ImageProvenanceBadgeProps {
  kind: ImageProvenanceKind;
  className?: string;
  compact?: boolean;
}

export function ImageProvenanceBadge({
  kind,
  className = '',
  compact = false,
}: ImageProvenanceBadgeProps) {
  const copy = BADGE_COPY[kind];
  return (
    <span
      role="note"
      title={copy.detail}
      aria-label={`Image provenance: ${copy.label}. ${copy.detail}`}
      data-testid={`provenance-badge-${kind}`}
      className={`inline-flex max-w-full items-center rounded border px-1.5 py-0.5 font-mono font-semibold leading-tight ${compact ? 'text-[9px]' : 'text-[10px]'} ${copy.className} ${className}`}
    >
      {copy.label}
    </span>
  );
}
