/**
 * Evidence-led provenance vocabulary and seed registry.
 *
 * Origin describes how an asset is used/created; assessment describes how well
 * its provenance is evidenced. These dimensions must never be conflated.
 */
export type ProvenanceOrigin =
  | 'camera-photograph'
  | 'generated-image'
  | 'mockup-composite'
  | 'document-export'
  | 'ai-restoration'
  | 'local-derivative'
  | 'unknown';

export type ProvenanceAssessment = 'verified' | 'inferred' | 'unverified';

export type ProvenanceRights = 'documented' | 'unknown' | 'not-assessed';

export interface ImageProvenanceRecord {
  id: string;
  label: string;
  origin: ProvenanceOrigin;
  assessment: ProvenanceAssessment;
  evidence: string[];
  parentAssetId?: string;
  sourceCreator?: string;
  sourceReference?: string;
  toolOrModel?: string;
  rights: ProvenanceRights;
  sha256?: string;
  notes?: string;
}

export const IMAGE_PROVENANCE_REGISTRY: Readonly<Record<string, ImageProvenanceRecord>> = {
  'aktops-generated-blanks': {
    id: 'aktops-generated-blanks',
    label: 'AKTOps generated mock-up blanks',
    origin: 'generated-image',
    assessment: 'inferred',
    evidence: ['src/data/mockupScenes.ts explicitly describes HD_TECHWEAR_MOCKUP_SCENES as Generated 8K blanks.'],
    rights: 'not-assessed',
    notes: 'Generated status is supported by the scene data comment; no per-file prompt or generation record is present.',
  },
  'presentation-backplates': {
    id: 'presentation-backplates',
    label: 'Presentation mock-up backplates',
    origin: 'mockup-composite',
    assessment: 'inferred',
    evidence: ['Repository usage places these images as mock-up scene backplates and placement surfaces.'],
    rights: 'not-assessed',
    notes: 'This is an asset-role classification, not a claim about whether the underlying image was photographed or generated.',
  },
  'room-scene-backgrounds': {
    id: 'room-scene-backgrounds',
    label: 'Interior room scene backgrounds',
    origin: 'unknown',
    assessment: 'unverified',
    evidence: ['Repository audit found no source, photographer, camera, date, or licence record.'],
    rights: 'unknown',
    notes: 'Could be generated, staged, or licensed stock; visual appearance is not proof.',
  },
  'sharon-gallery-images': {
    id: 'sharon-gallery-images',
    label: 'Sharon documentary-style gallery images',
    origin: 'camera-photograph',
    assessment: 'unverified',
    evidence: ['Visual appearance is photographic; repository lacks original capture and creator records.'],
    rights: 'unknown',
    notes: 'Do not promote to verified photography until source and rights evidence are reviewed.',
  },
  'artwork-source-export': {
    id: 'artwork-source-export',
    label: 'Preloaded artwork source PDF',
    origin: 'document-export',
    assessment: 'inferred',
    evidence: ['PDF metadata identifies Apple Photos / Quartz PDFContext export.'],
    rights: 'not-assessed',
    notes: 'An Apple Photos export does not prove an untouched camera original.',
  },
  'preloaded-restoration': {
    id: 'preloaded-restoration',
    label: 'Preloaded restored drawing',
    origin: 'local-derivative',
    assessment: 'unverified',
    evidence: ['Repository contains a restored derivative and a source drawing.'],
    parentAssetId: 'artwork-source-export',
    rights: 'not-assessed',
    notes: 'The repository does not establish that this preloaded derivative was produced by the Gemini endpoint.',
  },
};

export function getMockupProvenanceRecord(sceneId: string): ImageProvenanceRecord {
  if (sceneId.startsWith('aktops-') && sceneId !== 'aktops-collection-hub') {
    return IMAGE_PROVENANCE_REGISTRY['aktops-generated-blanks'];
  }
  return IMAGE_PROVENANCE_REGISTRY['presentation-backplates'];
}

export function isVerifiedPhotography(record: ImageProvenanceRecord): boolean {
  return record.origin === 'camera-photograph' &&
    record.assessment === 'verified' &&
    record.rights === 'documented' &&
    Boolean(record.sourceCreator?.trim()) &&
    Boolean(record.sourceReference?.trim()) &&
    record.evidence.some((item) => Boolean(item.trim()));
}

export function canLabelAiRestored(record: ImageProvenanceRecord): boolean {
  return record.origin === 'ai-restoration' &&
    record.assessment !== 'unverified' &&
    Boolean(record.toolOrModel?.trim()) &&
    Boolean(record.parentAssetId) &&
    Boolean(record.sha256 && /^[a-f0-9]{64}$/i.test(record.sha256));
}
