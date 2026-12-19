import test from 'node:test';
import assert from 'node:assert/strict';
import {
  IMAGE_PROVENANCE_REGISTRY,
  canLabelAiRestored,
  getMockupProvenanceRecord,
  isVerifiedPhotography,
  type ImageProvenanceRecord,
} from './imageProvenance';

test('generated AKTOps blanks are not classified as verified camera photography', () => {
  const record = getMockupProvenanceRecord('aktops-mens-hoodie');
  assert.equal(record.origin, 'generated-image');
  assert.equal(isVerifiedPhotography(record), false);
});

test('mock-up backplates describe use, not capture method', () => {
  const record = getMockupProvenanceRecord('sharon-gallery-wall');
  assert.equal(record.origin, 'mockup-composite');
  assert.equal(record.assessment, 'inferred');
  assert.equal(isVerifiedPhotography(record), false);
});

test('documentary-looking gallery imagery remains unverified without source and rights evidence', () => {
  const record = IMAGE_PROVENANCE_REGISTRY['sharon-gallery-images'];
  assert.equal(record.assessment, 'unverified');
  assert.equal(isVerifiedPhotography(record), false);
});

test('verified photography requires creator, source reference, evidence and documented rights', () => {
  const valid: ImageProvenanceRecord = {
    id: 'verified-example',
    label: 'Verified source photo',
    origin: 'camera-photograph',
    assessment: 'verified',
    evidence: ['Original file supplied by the photographer.'],
    sourceCreator: 'Photographer',
    sourceReference: 'signed-delivery-001',
    rights: 'documented',
  };
  assert.equal(isVerifiedPhotography(valid), true);
  assert.equal(isVerifiedPhotography({ ...valid, rights: 'unknown' }), false);
  assert.equal(isVerifiedPhotography({ ...valid, sourceReference: undefined }), false);
  assert.equal(isVerifiedPhotography({ ...valid, evidence: ['   '] }), false);
});

test('preloaded restored artwork is not represented as an authenticated AI output', () => {
  const record = IMAGE_PROVENANCE_REGISTRY['preloaded-restoration'];
  assert.equal(record.origin, 'local-derivative');
  assert.equal(record.assessment, 'unverified');
  assert.equal(canLabelAiRestored(record), false);
});

test('AI restoration requires a recorded tool, parent and output hash', () => {
  const output: ImageProvenanceRecord = {
    id: 'session-restoration',
    label: 'AI restored output',
    origin: 'ai-restoration',
    assessment: 'inferred',
    evidence: ['Successful restore endpoint response in current session.'],
    parentAssetId: 'uploaded-source',
    toolOrModel: 'Gemini restoration endpoint',
    sha256: 'a'.repeat(64),
    rights: 'not-assessed',
  };
  assert.equal(canLabelAiRestored(output), true);
  assert.equal(canLabelAiRestored({ ...output, sha256: undefined }), false);
  assert.equal(canLabelAiRestored({ ...output, toolOrModel: undefined }), false);
  assert.equal(canLabelAiRestored({ ...output, sha256: 'not-a-hash' }), false);
});
