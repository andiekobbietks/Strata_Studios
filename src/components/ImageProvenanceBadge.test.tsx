import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { ImageProvenanceBadge } from './ImageProvenanceBadge';

test('provenance badges expose readable text and accessible descriptions', () => {
  const markup = renderToStaticMarkup(
    <ImageProvenanceBadge kind="verified-photography" />
  );
  assert.match(markup, /Verified photography/);
  assert.match(markup, /role="note"/);
  assert.match(markup, /aria-label="Image provenance: Verified photography/);
  assert.match(markup, /data-testid="provenance-badge-verified-photography"/);
});

test('generated mock-up and unverified artwork have distinct labels', () => {
  const generated = renderToStaticMarkup(
    <ImageProvenanceBadge kind="generated-mockup" />
  );
  const restored = renderToStaticMarkup(
    <ImageProvenanceBadge kind="restored-unverified" />
  );
  assert.match(generated, /Generated mock-up/);
  assert.match(restored, /Restored derivative · tool unverified/);
  assert.doesNotMatch(restored, /AI-restored in this session/);
});

test('compact badges retain their visible text and test identifier', () => {
  const markup = renderToStaticMarkup(
    <ImageProvenanceBadge kind="unverified-source" compact />
  );
  assert.match(markup, /Scene image · origin unverified/);
  assert.match(markup, /text-\[9px\]/);
  assert.match(markup, /data-testid="provenance-badge-unverified-source"/);
});
