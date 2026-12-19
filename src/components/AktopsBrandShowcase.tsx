import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Layers,
  MousePointer2,
  Palette,
  Shirt,
  Sparkles,
} from 'lucide-react';
import {
  AKTOPS_EXTRACTED_MERCH_ASSETS,
  AKTOPS_MARINE_BLUE_RAMP,
  AKTOPS_MENS_FLATLAY_URL,
  AKTOPS_PALE_CHARGE_RAMP,
  AKTOPS_SPACE_BLUE_RAMP,
  AKTOPS_TRUST_BLUE_PDF_URL,
  AKTOPS_WOMENS_FLATLAY_URL,
  AKTOPS_WORDMARK_SPLIT_PDF_URL,
} from '../data/aktopsBrand';
import type { MockupSceneId } from '../data/mockupScenes';

interface AktopsBrandShowcaseProps {
  logoSvg: string;
  onSelectHdMockup: (sceneId: MockupSceneId) => void;
  onGenerateLiveUkipoPdf: () => void;
}

type ColourwayId =
  | 'logo-ink'
  | 'pale-ink'
  | 'firing-ink'
  | 'logo-marine'
  | 'pale-marine';

const WORDMARK_COLOURWAYS: Array<{
  id: ColourwayId;
  label: string;
  bg: string;
  greenHex: string;
  note: string;
}> = [
  {
    id: 'logo-ink',
    label: 'Logo Green on Ink',
    bg: '#080808',
    greenHex: '#19E660',
    note: 'Default · #19E660 on #080808 ink (11.9:1 AA)',
  },
  {
    id: 'pale-ink',
    label: 'Pale Charge on Ink',
    bg: '#080808',
    greenHex: '#51EC86',
    note: 'Large areas & hover · #51EC86 on #080808 (13.1:1 AA)',
  },
  {
    id: 'firing-ink',
    label: 'DESIGN.md Firing on Ink',
    bg: '#080808',
    greenHex: '#39FF14',
    note: '404 high-energy variant · #39FF14 on #080808 (14.8:1 AA)',
  },
  {
    id: 'logo-marine',
    label: 'Logo Green on Marine',
    bg: '#091F40',
    greenHex: '#19E660',
    note: 'Trust Navy Page 900 · #19E660 on #091F40 (9.8:1 AA)',
  },
  {
    id: 'pale-marine',
    label: 'Pale Charge on Marine',
    bg: '#091F40',
    greenHex: '#51EC86',
    note: 'Trust Navy calm charge · #51EC86 on #091F40 (10.7:1 AA)',
  },
];

export function AktopsBrandShowcase({
  logoSvg,
  onSelectHdMockup,
  onGenerateLiveUkipoPdf,
}: AktopsBrandShowcaseProps) {
  const [collectionTab, setCollectionTab] = useState<'mens' | 'womens'>('mens');
  const [colourwayId, setColourwayId] = useState<ColourwayId>('logo-ink');
  const [kobbieFringe, setKobbieFringe] = useState(false);
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0, active: false });
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [activeAssetId, setActiveAssetId] = useState<string>('mens-chest-hoodie');

  const colourway =
    WORDMARK_COLOURWAYS.find((c) => c.id === colourwayId) ?? WORDMARK_COLOURWAYS[0];

  // Exact spec from AKTOps_Wordmark_404_Split_v2.pdf:
  // Resting split = 0.021em; pointer adds up to 0.04em sideways (0.061em total) & 0.014em vertical drift.
  const splitEm = pointerShift.active
    ? 0.021 + Math.abs(pointerShift.x) * 0.04
    : 0.021;
  const driftEm = pointerShift.active ? pointerShift.y * 0.014 : 0;

  const filteredAssets = AKTOPS_EXTRACTED_MERCH_ASSETS.filter(
    (a) => a.collection === collectionTab
  );

  const handleCopyHex = async (hex: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1400);
    }
  };

  return (
    <div
      data-testid="aktops-brand-showcase"
      className="flex-1 overflow-y-auto bg-[#06152C] text-[#E7EEF8]"
    >
      <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 space-y-8">
        {/* Top Hero Strip: Official AKTOps Brand System + Both PDF Guidelines */}
        <section className="rounded-lg bg-[#091F40] border border-[#164A99] p-5 lg:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <div
                className="w-20 h-16 rounded-md bg-[#080808] border border-[#164A99] p-2 flex items-center justify-center shrink-0 strata-svg-stage"
                dangerouslySetInnerHTML={{ __html: logoSvg }}
              />
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#19E660] tracking-wider">
                  AKTOPS BRAND SYSTEM · ANDREA KWABENA TECHNOLOGIES
                </p>
                <h1
                  className="text-xl lg:text-2xl text-white mt-0.5 leading-tight"
                  style={{
                    fontFamily: "'Exo 2', sans-serif",
                    fontWeight: 900,
                    letterSpacing: '-0.02em',
                  }}
                >
                  ANDIE<span className="text-[#19E660]">KOBBIE</span>TECH. — Male &amp; Female Collection + 404 Split Lab
                </h1>
                <p className="text-xs text-[#CADAF2] mt-1 leading-relaxed max-w-2xl">
                  Built directly from your attached Trust Blue &amp; Pale Charge guide, Wordmark 404 Split v2 spec, and Men&apos;s &amp; Women&apos;s techwear collections. Click any extracted merch item below to launch its high-definition live vector studio mockup.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={AKTOPS_TRUST_BLUE_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0D2C5B] border border-[#164A99] hover:border-[#19E660] rounded-md transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#609EFB]" aria-hidden="true" />
                Trust Blue PDF
              </a>
              <a
                href={AKTOPS_WORDMARK_SPLIT_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0D2C5B] border border-[#164A99] hover:border-[#19E660] rounded-md transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#609EFB]" aria-hidden="true" />
                404 Split v2 PDF
              </a>
              <button
                type="button"
                onClick={onGenerateLiveUkipoPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#080808] bg-[#19E660] hover:bg-[#35E973] rounded-md transition-colors whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Live UKIPO PDF (9 pp.)
              </button>
            </div>
          </div>
        </section>

        {/* Section 1: Extracted Male & Female Merch Collection Map -> HD Mockup Launcher */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                01. Extracted Male &amp; Female Techwear Collections (HD Studio Ready)
              </h2>
              <p className="text-xs text-[#A2C0EB] mt-0.5">
                Every garment, bag, headwear piece, and desk accessory extracted from your attached flatlays into dedicated HD live-vector mockups.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="AKTOps merch collection gender switch"
              className="inline-flex items-center p-1 bg-[#091F40] border border-[#164A99] rounded-md shrink-0"
            >
              <button
                type="button"
                role="tab"
                data-testid="aktops-tab-mens"
                aria-selected={collectionTab === 'mens'}
                onClick={() => {
                  setCollectionTab('mens');
                  setActiveAssetId('mens-chest-hoodie');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  collectionTab === 'mens'
                    ? 'bg-[#19E660] text-[#080808]'
                    : 'text-[#CADAF2] hover:text-white'
                }`}
              >
                Men&apos;s Collection (7)
              </button>
              <button
                type="button"
                role="tab"
                data-testid="aktops-tab-womens"
                aria-selected={collectionTab === 'womens'}
                onClick={() => {
                  setCollectionTab('womens');
                  setActiveAssetId('womens-cropped-hoodie');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  collectionTab === 'womens'
                    ? 'bg-[#19E660] text-[#080808]'
                    : 'text-[#CADAF2] hover:text-white'
                }`}
              >
                Women&apos;s Techwear (6)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left: Attached Original Reference Flatlay with Interactive Extraction Hotspots */}
            <div className="lg:col-span-5 bg-[#080808] border border-[#164A99] rounded-lg overflow-hidden flex flex-col">
              <div className="px-3.5 py-2.5 border-b border-[#164A99]/60 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-white">
                  {collectionTab === 'mens'
                    ? "Men's Reference Flatlay"
                    : "Women's Techwear Flatlay"}
                </span>
                <span className="font-mono text-[#609EFB]">
                  Click pin → HD mockup
                </span>
              </div>
              <div className="relative flex-1 min-h-[340px] bg-[#0B0D11] flex items-center justify-center p-2">
                <div className="relative inline-block max-h-[460px] overflow-hidden rounded">
                  <img
                    src={
                      collectionTab === 'mens'
                        ? AKTOPS_MENS_FLATLAY_URL
                        : AKTOPS_WOMENS_FLATLAY_URL
                    }
                    alt={
                      collectionTab === 'mens'
                        ? "ANDIEKOBBIETECH Men's Techwear Collection Flatlay"
                        : "ANDIEKOBBIETECH Women's Techwear Collection Flatlay"
                    }
                    referrerPolicy="no-referrer"
                    className="max-h-[450px] w-auto object-contain block"
                  />
                  {filteredAssets.map((asset, idx) => {
                    const selected = activeAssetId === asset.id;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          setActiveAssetId(asset.id);
                          onSelectHdMockup(asset.targetSceneId);
                        }}
                        onMouseEnter={() => setActiveAssetId(asset.id)}
                        aria-label={`Open HD mockup for ${asset.name}`}
                        style={{
                          left: `${asset.hotspot.x}%`,
                          top: `${asset.hotspot.y}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-[10px] font-mono font-bold flex items-center justify-center border transition-transform ${
                          selected
                            ? 'bg-[#19E660] text-[#080808] border-white scale-115 shadow-md'
                            : 'bg-[#091F40]/90 text-[#19E660] border-[#19E660] hover:scale-110'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Extracted HD Asset Roster */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-2.5">
              <div className="space-y-2">
                {filteredAssets.map((asset, idx) => {
                  const selected = activeAssetId === asset.id;
                  return (
                    <div
                      key={asset.id}
                      onMouseEnter={() => setActiveAssetId(asset.id)}
                      className={`p-3 rounded-md border transition-colors flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-[#0D2C5B] border-[#19E660]'
                          : 'bg-[#091F40] border-[#164A99]/80 hover:border-[#609EFB]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="w-6 h-6 rounded bg-[#06152C] border border-[#164A99] text-[#19E660] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          0{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold text-white">
                            <span className="truncate">{asset.name}</span>
                            <span className="text-[10px] font-mono text-[#609EFB] shrink-0">
                              · {asset.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A2C0EB] mt-0.5 leading-snug">
                            {asset.spec}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectHdMockup(asset.targetSceneId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#080808] bg-[#35E973] hover:bg-[#51EC86] rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        <Shirt className="w-3 h-3" aria-hidden="true" />
                        Open HD
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="px-3.5 py-2.5 rounded-md bg-[#091F40] border border-[#164A99]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#CADAF2]">
                <span>
                  {collectionTab === 'womens'
                    ? "Women's Techwear Palette: #3AFF57 Neon · #0E1015 Obsidian · #FFFFFF Crisp White"
                    : "Men's Collection Palette: #19E660 Logo Green · #0E1015 Obsidian · #C4C7CC Heather Ash"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onSelectHdMockup(
                      collectionTab === 'womens'
                        ? 'aktops-womens-techwear'
                        : 'aktops-mens-hoodie'
                    )
                  }
                  className="font-semibold text-[#19E660] hover:underline whitespace-nowrap"
                >
                  Launch Primary HD Scene →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Wordmark 404 Chromatic Split Lab (Exact PDF v2 Spec) */}
        <section className="bg-[#091F40] border border-[#164A99] rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#19E660]" aria-hidden="true" />
                02. Interactive Wordmark 404 Split Lab (Version 2 Spec)
              </h2>
              <p className="text-xs text-[#A2C0EB] mt-0.5">
                Move your pointer over the wordmark below to inspect the live 0.021em → 0.061em chromatic screen split and 0.014em vertical drift.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#CADAF2] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={kobbieFringe}
                onChange={(e) => setKobbieFringe(e.target.checked)}
                className="accent-[#19E660]"
              />
              Optional fringe on KOBBIE
            </label>
          </div>

          {/* Interactive Pointer-Reactive Stage */}
          <div
            data-testid="aktops-404-stage"
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
              const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
              setPointerShift({ x: nx, y: ny, active: true });
            }}
            onPointerLeave={() => setPointerShift({ x: 0, y: 0, active: false })}
            style={{ backgroundColor: colourway.bg }}
            className="relative rounded-md border border-[#164A99] py-10 px-4 flex flex-col items-center justify-center overflow-hidden select-none cursor-crosshair transition-colors duration-200"
          >
            <div
              className="relative font-black tracking-[-0.02em] text-3xl sm:text-5xl lg:text-6xl leading-none"
              style={{ fontFamily: "'Exo 2', 'Plus Jakarta Sans', sans-serif" }}
            >
              {/* BEFORE layer: #39FF14 shifted left, opacity 0.70, mix-blend-mode: screen */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none transition-transform duration-150"
                style={{
                  transform: `translate(${-splitEm}em, ${-driftEm}em)`,
                  opacity: 0.7,
                  mixBlendMode: 'screen',
                }}
              >
                <span className="text-[#39FF14]">ANDIE</span>
                <span style={{ color: kobbieFringe ? '#39FF14' : 'transparent' }}>
                  KOBBIE
                </span>
                <span className="text-[#39FF14]">TECH.</span>
              </div>

              {/* AFTER layer: #FF5555 shifted right, opacity 0.50, mix-blend-mode: screen */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none transition-transform duration-150"
                style={{
                  transform: `translate(${splitEm}em, ${driftEm}em)`,
                  opacity: 0.5,
                  mixBlendMode: 'screen',
                }}
              >
                <span className="text-[#FF5555]">ANDIE</span>
                <span style={{ color: kobbieFringe ? '#FF5555' : 'transparent' }}>
                  KOBBIE
                </span>
                <span className="text-[#FF5555]">TECH.</span>
              </div>

              {/* BASE layer */}
              <div className="relative">
                <span className="text-white">ANDIE</span>
                <span style={{ color: colourway.greenHex }}>KOBBIE</span>
                <span className="text-white">TECH.</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-[#A2C0EB]">
              <span className="inline-flex items-center gap-1.5">
                <MousePointer2 className="w-3 h-3 text-[#19E660]" aria-hidden="true" />
                Split: {splitEm.toFixed(3)}em · Drift: {driftEm.toFixed(3)}em
              </span>
              <span>·</span>
              <span>{colourway.note}</span>
            </div>
          </div>

          {/* 5 Official Colourway Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {WORDMARK_COLOURWAYS.map((cw) => {
              const active = cw.id === colourwayId;
              return (
                <button
                  key={cw.id}
                  type="button"
                  onClick={() => setColourwayId(cw.id)}
                  className={`px-2.5 py-2 rounded-md border text-left transition-colors ${
                    active
                      ? 'bg-[#0D2C5B] border-[#19E660] text-white'
                      : 'bg-[#06152C] border-[#164A99]/70 text-[#CADAF2] hover:border-[#609EFB]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-xs border border-white/25 shrink-0"
                      style={{ backgroundColor: cw.bg }}
                    />
                    <span
                      className="w-3 h-3 rounded-xs border border-white/25 shrink-0"
                      style={{ backgroundColor: cw.greenHex }}
                    />
                    <span className="text-[11px] font-semibold truncate">{cw.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 3: Trust Blue (Hue 216), Space Blue (Hue 232) & Pale Charge Colour Ramps */}
        <section className="space-y-4 pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#609EFB]" aria-hidden="true" />
                03. Trust Blue, Space Blue &amp; Pale Charge Design Tokens
              </h2>
              <p className="text-xs text-[#A2C0EB] mt-0.5">
                Green means do something; blue means trust, information, and where you are. Click any swatch to copy its exact HEX token.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#609EFB]">
              Hue 141° → 216° → 232°
            </span>
          </div>

          <div className="space-y-4">
            {[
              { title: 'Pale Charge Fluorescent Ramp (Hue 141°)', swatches: AKTOPS_PALE_CHARGE_RAMP },
              { title: 'Marine Blue — Working Trust Ramp (Hue 216°)', swatches: AKTOPS_MARINE_BLUE_RAMP },
              { title: 'Space Blue — Rare Hero Backdrop Ramp (Hue 232°)', swatches: AKTOPS_SPACE_BLUE_RAMP },
            ].map((group) => (
              <div key={group.title} className="space-y-2">
                <h3 className="text-xs font-semibold text-[#CADAF2]">{group.title}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
                  {group.swatches.map((sw) => {
                    const isCopied = copiedHex === sw.hex;
                    return (
                      <button
                        key={`${group.title}-${sw.step}`}
                        type="button"
                        onClick={() => handleCopyHex(sw.hex)}
                        className="group rounded-md border border-[#164A99]/80 bg-[#091F40] hover:border-[#19E660] overflow-hidden text-left transition-colors"
                      >
                        <div
                          className="h-10 w-full border-b border-white/10"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <div className="p-2">
                          <div className="text-[11px] font-semibold text-white truncate">
                            {sw.step}
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-[#A2C0EB] mt-0.5">
                            <span>{sw.hex}</span>
                            {isCopied ? (
                              <Check className="w-3 h-3 text-[#19E660]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" aria-hidden="true" />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
