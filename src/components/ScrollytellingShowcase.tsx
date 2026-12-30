import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bug,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  HelpCircle,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { SHARON_EXACT_VECTOR_SVG } from '../data/sharonBrand';
import { SHARON_HOUSE_OF_US_SVG } from '../data/sharonHouseOfUsSvg';
import { sanitizeSvgMarkup } from '../utils/svgDomBridge';
import type { SvgLayerItem } from '../utils/svgLayerEngine';
import { StudioTooltip } from './StudioTooltip';
import {
  DEFAULT_TIMING_CONTROLS,
  EASING_OPTIONS,
  HOUSE_OF_US_CHOREOGRAPHY,
  MOTION_PRESET_OPTIONS,
  SHARON_KS_CHOREOGRAPHY,
  applyMotionPresetToChoreography,
  applyTimingAndEasingToChoreography,
  applyTonninaStylesToSvgRoot,
  buildDynamicChoreographyForLayerIds,
  calculateTonninaFrameStyles,
  generateControllerCodeSnippet,
  generateStandaloneScrollyHtml,
  type MotionPresetId,
  type ScrollControllerKind,
  type ScrollyArtworkId,
  type TimingControlsConfig,
  type TonninaFrameSnapshot,
} from '../utils/tonninaScrollEngine';

interface ScrollytellingShowcaseProps {
  activeBrandName: string;
  activeCanvasSvg: string;
  activeCanvasLayers: SvgLayerItem[];
  onLoadHouseOfUsIntoLayers: () => void;
  onOpenActiveLayersForBreakApart: () => void;
  onExportLayeredSvg: (svgMarkup: string, filename: string) => void;
  onExportStandaloneHtml?: (htmlMarkup: string, filename: string) => void;
  experienceMode?: 'easy' | 'pro';
}

const CONTROLLER_OPTIONS: Array<{
  id: ScrollControllerKind;
  label: string;
  shortLabel: string;
  summary: string;
}> = [
  {
    id: 'd3-interpolate',
    label: 'd3-interpolate (Tonnina)',
    shortLabel: 'd3-interpolate',
    summary: 'Exact keyframe bracket & interpolateObject() loop inspired by albinotonnina.com.',
  },
  {
    id: 'gsap-scrolltrigger',
    label: 'GSAP ScrollTrigger',
    shortLabel: 'GSAP',
    summary: 'Scrubbed timeline targeting each <g id="..."> inside one pinned <svg> stage.',
  },
  {
    id: 'css-scroll-timeline',
    label: 'CSS scroll()',
    shortLabel: 'CSS scroll()',
    summary: 'Zero-JS native scroll-driven @keyframes using animation-timeline: scroll().',
  },
];

const ARTWORK_OPTIONS: Array<{
  id: ScrollyArtworkId;
  label: string;
  shortLabel: string;
}> = [
  {
    id: 'house-of-us',
    label: 'Sharon · House of Us (Recent PDF)',
    shortLabel: 'House of Us',
  },
  {
    id: 'sharon-ks',
    label: 'Sharon Kostini · KS Monogram',
    shortLabel: 'KS Monogram',
  },
  {
    id: 'active-canvas',
    label: 'Active Strata Canvas',
    shortLabel: 'Active Canvas',
  },
];

const SCROLL_STAGE_HEIGHT_PX = 4200;

export function ScrollytellingShowcase({
  activeBrandName,
  activeCanvasSvg,
  activeCanvasLayers,
  onLoadHouseOfUsIntoLayers,
  onOpenActiveLayersForBreakApart,
  onExportLayeredSvg,
  onExportStandaloneHtml,
  experienceMode = 'pro',
}: ScrollytellingShowcaseProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);
  const codeSectionRef = useRef<HTMLElement>(null);
  const assemblyPopoverRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const autoPlayRafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const [artworkId, setArtworkId] = useState<ScrollyArtworkId>('house-of-us');
  const [motionPreset, setMotionPreset] = useState<MotionPresetId>('explode');
  const [timingControls, setTimingControls] = useState<TimingControlsConfig>(
    DEFAULT_TIMING_CONTROLS
  );
  const [timingPanelOpen, setTimingPanelOpen] = useState<boolean>(true);
  const [controller, setController] = useState<ScrollControllerKind>('d3-interpolate');
  const [debuggerOpen, setDebuggerOpen] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [hoveredLayerId, setHoveredLayerId] = useState<string | null>(null);
  const [assemblyTooltipOpen, setAssemblyTooltipOpen] = useState<boolean>(false);
  const [backdropMode, setBackdropMode] = useState<'paper' | 'white' | 'obsidian'>('paper');
  const isEasyMode = experienceMode === 'easy';

  // Resolve visible layers from active Strata canvas for dynamic choreography
  const visibleActiveLayers = useMemo(() => {
    const visible = activeCanvasLayers.filter((l) => l.visible);
    return (visible.length > 0 ? visible : activeCanvasLayers).map((l) => ({
      id: l.id,
      label: l.label,
      role: l.plateTag ? `Plate: ${l.plateTag}` : undefined,
    }));
  }, [activeCanvasLayers]);

  const baseChoreography = useMemo(() => {
    if (artworkId === 'house-of-us') return HOUSE_OF_US_CHOREOGRAPHY;
    if (artworkId === 'sharon-ks') return SHARON_KS_CHOREOGRAPHY;
    return buildDynamicChoreographyForLayerIds(
      visibleActiveLayers,
      `${activeBrandName} · Live Canvas`
    );
  }, [artworkId, visibleActiveLayers, activeBrandName]);

  const presetChoreography = useMemo(
    () => applyMotionPresetToChoreography(baseChoreography, motionPreset),
    [baseChoreography, motionPreset]
  );

  const choreography = useMemo(
    () => applyTimingAndEasingToChoreography(presetChoreography, timingControls),
    [presetChoreography, timingControls]
  );

  const rawSvg = useMemo(() => {
    if (artworkId === 'house-of-us') return SHARON_HOUSE_OF_US_SVG;
    if (artworkId === 'sharon-ks') return SHARON_EXACT_VECTOR_SVG;
    return activeCanvasSvg || SHARON_HOUSE_OF_US_SVG;
  }, [artworkId, activeCanvasSvg]);

  const sanitizedSvg = useMemo(() => sanitizeSvgMarkup(rawSvg), [rawSvg]);

  const codeSnippet = useMemo(
    () => generateControllerCodeSnippet(controller, choreography, timingControls),
    [controller, choreography, timingControls]
  );

  const [snapshot, setSnapshot] = useState<TonninaFrameSnapshot>(() =>
    calculateTonninaFrameStyles(
      reducedMotion ? choreography.totalFrames : 0,
      choreography
    )
  );

  // Sync direct DOM styles onto the single <svg> stage (Albino Tonnina tickFunction pattern)
  const applyFrame = useCallback(
    (frame: number, syncState = true) => {
      const effectiveFrame = reducedMotion ? choreography.totalFrames : frame;
      const clamped = Math.max(0, Math.min(choreography.totalFrames, effectiveFrame));
      lastFrameRef.current = clamped;

      const nextSnapshot = calculateTonninaFrameStyles(clamped, choreography);
      const svgEl = svgHostRef.current?.querySelector('svg') as SVGElement | null;
      if (svgEl) {
        svgEl.style.overflow = 'visible';
        svgEl.style.width = '100%';
        svgEl.style.height = '100%';
        svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        applyTonninaStylesToSvgRoot(svgEl, nextSnapshot);
      }

      if (syncState) {
        setSnapshot(nextSnapshot);
      }
    },
    [choreography, reducedMotion]
  );

  // Re-apply frame whenever artwork, SVG markup, or reducedMotion changes
  useEffect(() => {
    const startFrame = reducedMotion ? choreography.totalFrames : lastFrameRef.current;
    // Defer one microtask/frame so dangerouslySetInnerHTML has mounted the new SVG node
    const id = window.requestAnimationFrame(() => {
      applyFrame(startFrame, true);
    });
    return () => window.cancelAnimationFrame(id);
  }, [sanitizedSvg, choreography, reducedMotion, applyFrame]);

  // Reset scroll to frame 0 when switching artwork (unless reduced motion)
  const handleSelectArtwork = useCallback(
    (nextId: ScrollyArtworkId) => {
      setIsPlaying(false);
      setHighlightedId(null);
      setHoveredLayerId(null);
      setArtworkId(nextId);
      const target = reducedMotion ? SCROLL_STAGE_HEIGHT_PX : 0;
      lastFrameRef.current = target;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    },
    [reducedMotion]
  );

  // Scroll listener -> rAF-throttled Tonnina tickFunction
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || reducedMotion) return;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = window.requestAnimationFrame(() => {
      const maxScroll = Math.max(1, SCROLL_STAGE_HEIGHT_PX - 100);
      const chapterTrack = el.querySelector('[data-tonnina-track]') as HTMLElement | null;
      const trackHeight = chapterTrack
        ? Math.max(1, chapterTrack.offsetHeight - el.clientHeight * 0.65)
        : maxScroll;
      const ratio = Math.max(0, Math.min(1, el.scrollTop / trackHeight));
      const frame = ratio * choreography.totalFrames;
      applyFrame(frame, true);
      rafRef.current = null;
    });
  }, [choreography.totalFrames, applyFrame, reducedMotion]);

  // Jump cleanly to any frame (syncs both scrollTop and direct SVG styles)
  const jumpToFrame = useCallback(
    (targetFrame: number, smooth = true) => {
      const clamped = Math.max(0, Math.min(choreography.totalFrames, targetFrame));
      setIsPlaying(false);
      applyFrame(clamped, true);

      const el = scrollContainerRef.current;
      if (!el) return;
      const chapterTrack = el.querySelector('[data-tonnina-track]') as HTMLElement | null;
      const trackHeight = chapterTrack
        ? Math.max(1, chapterTrack.offsetHeight - el.clientHeight * 0.65)
        : Math.max(1, el.scrollHeight - el.clientHeight);
      const targetScrollTop = (clamped / choreography.totalFrames) * trackHeight;
      el.scrollTo({
        top: targetScrollTop,
        behavior: smooth && !reducedMotion ? 'smooth' : 'auto',
      });
    },
    [choreography.totalFrames, applyFrame, reducedMotion]
  );

  // Highlight a specific <g id="..."> inside the single SVG DOM tree on click/hover
  useEffect(() => {
    const svgEl = svgHostRef.current?.querySelector('svg');
    if (!svgEl) return;
    const allGroups = svgEl.querySelectorAll('g[id]');
    allGroups.forEach((g) => {
      if (hoveredLayerId && g.id === hoveredLayerId) {
        g.setAttribute('data-scrolly-hovered', 'true');
      } else {
        g.removeAttribute('data-scrolly-hovered');
      }

      if (!highlightedId) {
        g.removeAttribute('data-strata-highlight');
        (g as SVGElement).style.filter = '';
        return;
      }
      if (g.id === highlightedId) {
        g.setAttribute('data-strata-highlight', 'active');
        (g as SVGElement).style.filter = 'drop-shadow(0 0 8px rgba(117, 44, 45, 0.55))';
      } else {
        g.removeAttribute('data-strata-highlight');
        (g as SVGElement).style.filter = 'opacity(0.28)';
      }
    });
  }, [highlightedId, hoveredLayerId, sanitizedSvg, snapshot.currentFrame]);

  // Close the interactive assembly explainer tooltip on Escape or outside click
  useEffect(() => {
    if (!assemblyTooltipOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAssemblyTooltipOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        assemblyPopoverRef.current &&
        !assemblyPopoverRef.current.contains(e.target as Node)
      ) {
        setAssemblyTooltipOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [assemblyTooltipOpen]);

  const resolveHoveredGroupElement = (target: EventTarget | null): SVGGElement | null => {
    if (!(target instanceof Element)) return null;
    const svgEl = svgHostRef.current?.querySelector('svg');
    if (!svgEl) return null;
    let node: Element | null = target;
    let directGroup: SVGGElement | null = null;
    while (node && node !== svgEl) {
      if (node.tagName.toLowerCase() === 'g' && node.id) {
        directGroup = node as SVGGElement;
      }
      node = node.parentElement;
    }
    return directGroup;
  };

  const hoveredLayerDetails = useMemo(() => {
    if (!hoveredLayerId) return null;
    const selector = `#${hoveredLayerId}`;
    const styleEntry = snapshot.styles[selector];
    const transition = choreography.transitions.find((t) => t.selector === selector);
    if (!styleEntry && !transition) return null;

    const status = styleEntry
      ? styleEntry.nextKeyframe === null
        ? 'Locked at final position'
        : styleEntry.isActive
          ? `Assembling · ${Math.round(styleEntry.progress * 100)}%`
          : styleEntry.progress <= 0
            ? 'Waiting for scroll range'
            : 'In transition'
      : 'Targetable SVG group';

    return {
      layerId: hoveredLayerId,
      label: transition?.label ?? styleEntry?.label ?? hoveredLayerId,
      role: transition?.role ?? 'SVG <g> Layer',
      status,
      bracket: styleEntry
        ? styleEntry.nextKeyframe !== null
          ? `${styleEntry.activeKeyframe} → ${styleEntry.nextKeyframe}px`
          : `${styleEntry.activeKeyframe}px (locked)`
        : '—',
      opacity: styleEntry ? Math.round(styleEntry.opacity * 100) : 100,
      transform: styleEntry?.transform ?? 'translate(0px, 0px) scale(1) rotate(0deg)',
    };
  }, [hoveredLayerId, snapshot.styles, choreography.transitions]);

  // Auto-play smooth scrubber demonstration
  useEffect(() => {
    if (!isPlaying || reducedMotion) return;

    let prevTime = performance.now();
    const speedPerSec = 520 * timingControls.speedMultiplier;

    const step = (now: number) => {
      const dt = Math.min(0.06, (now - prevTime) / 1000);
      prevTime = now;
      const nextFrame = lastFrameRef.current + speedPerSec * dt;

      if (nextFrame >= choreography.totalFrames) {
        applyFrame(choreography.totalFrames, true);
        const el = scrollContainerRef.current;
        if (el) {
          const chapterTrack = el.querySelector('[data-tonnina-track]') as HTMLElement | null;
          const trackHeight = chapterTrack
            ? Math.max(1, chapterTrack.offsetHeight - el.clientHeight * 0.65)
            : Math.max(1, el.scrollHeight - el.clientHeight);
          el.scrollTop = trackHeight;
        }
        setIsPlaying(false);
        return;
      }

      applyFrame(nextFrame, true);
      const el = scrollContainerRef.current;
      if (el) {
        const chapterTrack = el.querySelector('[data-tonnina-track]') as HTMLElement | null;
        const trackHeight = chapterTrack
          ? Math.max(1, chapterTrack.offsetHeight - el.clientHeight * 0.65)
          : Math.max(1, el.scrollHeight - el.clientHeight);
        el.scrollTop = (nextFrame / choreography.totalFrames) * trackHeight;
      }
      autoPlayRafRef.current = window.requestAnimationFrame(step);
    };

    if (lastFrameRef.current >= choreography.totalFrames - 10) {
      applyFrame(0, true);
    }
    autoPlayRafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (autoPlayRafRef.current !== null) {
        window.cancelAnimationFrame(autoPlayRafRef.current);
      }
    };
  }, [
    isPlaying,
    reducedMotion,
    choreography.totalFrames,
    applyFrame,
    timingControls.speedMultiplier,
  ]);

  // Albino Tonnina signature Ctrl/Cmd + D Animation Debugger toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDebuggerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (autoPlayRafRef.current !== null) window.cancelAnimationFrame(autoPlayRafRef.current);
    };
  }, []);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleExportCurrentLayeredSvg = () => {
    const slug =
      artworkId === 'house-of-us'
        ? 'sharon-house-of-us-layered'
        : artworkId === 'sharon-ks'
          ? 'sharon-kostini-ks-layered'
          : `${activeBrandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-layered`;
    onExportLayeredSvg(sanitizedSvg, `${slug}.svg`);
  };

  const handleExportHtmlSite = () => {
    const slug =
      artworkId === 'house-of-us'
        ? `sharon-house-of-us-${motionPreset}`
        : artworkId === 'sharon-ks'
          ? `sharon-kostini-ks-${motionPreset}`
          : `${activeBrandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${motionPreset}`;
    const html = generateStandaloneScrollyHtml(choreography, sanitizedSvg, motionPreset);
    onExportStandaloneHtml?.(html, `${slug}-scrolly.html`);
  };

  const stageBgClass =
    backdropMode === 'obsidian'
      ? 'bg-[#111315] border-[#2A2F35]'
      : backdropMode === 'white'
        ? 'bg-white border-[#E4E6E8]'
        : 'bg-[#FAF9F6] border-[#DFDBD3]';

  const stageSvgFilter =
    backdropMode === 'obsidian' && artworkId === 'house-of-us'
      ? 'invert(1) brightness(1.08)'
      : undefined;

  return (
    <main
      id="artboard"
      data-testid="scrollytelling-showcase"
      className="flex-1 min-w-0 flex flex-col bg-[#F5F4F0] text-[#11181C] overflow-hidden"
    >
      {/* Clean Flat Editorial Control Bar (zero gradients, wraps cleanly on narrow mobile) */}
      <div className="bg-white border-b border-[#E4E6E8] px-3 sm:px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-display text-sm font-bold text-[#11181C] whitespace-nowrap shrink-0">
            Scrollytelling Stage
          </span>
          <span className="hidden sm:inline text-[#CBD2D9]" aria-hidden="true">
            |
          </span>
          <div
            role="tablist"
            aria-label="Choose layered SVG artwork"
            className="flex flex-wrap items-center gap-1 border border-[#D8DCE0] rounded-md bg-[#FAF9F6] p-0.5"
          >
            {ARTWORK_OPTIONS.map((opt) => {
              const active = artworkId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`scrolly-artwork-${opt.id}`}
                  onClick={() => handleSelectArtwork(opt.id)}
                  className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#11181C] text-white'
                      : 'text-[#5A6570] hover:text-[#11181C] hover:bg-white'
                  }`}
                >
                  <span className="hidden xl:inline">{opt.label}</span>
                  <span className="xl:hidden">{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="scrolly-break-apart-btn"
            onClick={() => {
              if (artworkId === 'house-of-us') {
                onLoadHouseOfUsIntoLayers();
              } else {
                onOpenActiveLayersForBreakApart();
              }
            }}
            className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-[#11181C] bg-[#FAF9F6] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Scissors className="w-3.5 h-3.5 text-[#752C2D]" aria-hidden="true" />
            <span>Open &amp; Break Apart</span>
          </button>

          <button
            type="button"
            data-testid="scrolly-export-layered-svg-btn"
            onClick={handleExportCurrentLayeredSvg}
            className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export Layered SVG</span>
            <span className="sm:hidden">SVG</span>
          </button>

          {onExportStandaloneHtml && (
            <button
              type="button"
              data-testid="scrolly-export-html-btn"
              onClick={handleExportHtmlSite}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-white bg-[#752C2D] hover:bg-[#5E2324] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export HTML Site</span>
              <span className="sm:hidden">HTML</span>
            </button>
          )}

          {!isEasyMode && (
            <button
              type="button"
              data-testid="scrolly-debugger-toggle-btn"
              aria-pressed={debuggerOpen}
              onClick={() => setDebuggerOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold border rounded-md transition-colors whitespace-nowrap shrink-0 ${
                debuggerOpen
                  ? 'bg-[#752C2D] border-[#752C2D] text-white'
                  : 'bg-white border-[#D8DCE0] text-[#11181C] hover:bg-[#FAF9F6]'
              }`}
            >
              <Bug className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Debugger</span>
            </button>
          )}
        </div>
      </div>

      {/* Dedicated Scrollable Story Track */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        data-testid="scrollytelling-scroll-track"
        className="flex-1 min-h-0 overflow-y-auto scroll-smooth pb-24 md:pb-8"
      >
        <div className="max-w-[1380px] mx-auto px-4 lg:px-8 pt-4 pb-10 space-y-6">
          {/* Editorial Intro Masthead */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[#DFDBD3] pb-4">
            <div className="space-y-1 max-w-3xl">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#752C2D]">
                Albino Tonnina Scroll Engine · d3-interpolate Exemplar
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#11181C] text-balance">
                {choreography.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                {choreography.subtitle}. Scroll down—or pick any chapter—to assemble every{' '}
                <code className="font-mono text-[11px] bg-[#ECEAE4] px-1 py-0.5 rounded text-[#11181C] whitespace-nowrap">
                  &lt;g id&gt;
                </code>{' '}
                layer inside one DOM tree.
              </p>

              {/* Motion Preset Switcher & Timing Toggle */}
              <div className="pt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-[#5A6570]">Motion preset</span>
                <div
                  role="group"
                  aria-label="Choose scrollytelling motion preset"
                  className="inline-flex border border-[#D8DCE0] rounded-md bg-white p-0.5"
                >
                  {MOTION_PRESET_OPTIONS.map((preset) => {
                    const active = motionPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`scrolly-preset-${preset.id}`}
                        aria-pressed={active}
                        onClick={() => {
                          setIsPlaying(false);
                          setMotionPreset(preset.id);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#752C2D] text-white'
                            : 'text-[#5A6570] hover:text-[#11181C] hover:bg-[#FAF9F6]'
                        }`}
                      >
                        {preset.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  data-testid="scrolly-timing-toggle-btn"
                  aria-expanded={timingPanelOpen}
                  onClick={() => setTimingPanelOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                    timingPanelOpen
                      ? 'bg-[#11181C] border-[#11181C] text-white'
                      : 'bg-white border-[#D8DCE0] text-[#4B5563] hover:text-[#11181C]'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                  <span>Timing &amp; Easing</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="scrolly-autoplay-btn"
                onClick={() => {
                  if (reducedMotion) {
                    setReducedMotion(false);
                    applyFrame(0, true);
                    setIsPlaying(true);
                    return;
                  }
                  setIsPlaying((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-white bg-[#11181C] hover:bg-[#232A30] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause Assembly</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play Full Story</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="scrolly-jump-code-btn"
                onClick={() => {
                  codeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-2 text-xs font-semibold text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Code2 className="w-3.5 h-3.5 text-[#1C381D]" aria-hidden="true" />
                <span>Copy Code</span>
              </button>

              <label className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-2 text-xs font-medium text-[#4B5563] bg-white border border-[#D8DCE0] rounded-md cursor-pointer whitespace-nowrap shrink-0">
                <input
                  type="checkbox"
                  data-testid="scrolly-reduced-motion-toggle"
                  checked={reducedMotion}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setReducedMotion(checked);
                    setIsPlaying(false);
                    applyFrame(checked ? choreography.totalFrames : 0, true);
                  }}
                  className="accent-[#1C381D]"
                />
                <span>Reduced motion</span>
              </label>
            </div>
          </div>

          {/* Editable Timing & Easing Controls Bar (Zero Gradients) */}
          {timingPanelOpen && (
            <section
              data-testid="scrolly-timing-panel"
              aria-label="Editable scrollytelling timing and easing controls"
              className="rounded-lg border border-[#DFDBD3] bg-white px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-[#5A6570] whitespace-nowrap">
                  Easing curve
                </span>
                <div
                  role="group"
                  aria-label="Choose animation easing curve"
                  className="inline-flex flex-wrap border border-[#D8DCE0] rounded-md bg-[#FAF9F6] p-0.5 gap-0.5"
                >
                  {EASING_OPTIONS.map((opt) => {
                    const active = timingControls.easing === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`scrolly-easing-${opt.id}`}
                        aria-pressed={active}
                        onClick={() =>
                          setTimingControls((prev) => ({ ...prev, easing: opt.id }))
                        }
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#1C381D] text-white'
                            : 'text-[#5A6570] hover:text-[#11181C] hover:bg-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 xl:gap-4 flex-1 max-w-2xl">
                <label className="flex flex-col gap-1 text-[11px]">
                  <span className="flex items-center justify-between text-[#5A6570] font-medium">
                    <span>Scroll length</span>
                    <span
                      data-testid="scrolly-scroll-length-value"
                      className="font-mono text-[#11181C] tabular-nums"
                    >
                      {timingControls.scrollDistancePx}px
                    </span>
                  </span>
                  <input
                    type="range"
                    data-testid="scrolly-scroll-length-slider"
                    aria-label="Scroll track length in pixels"
                    min={2000}
                    max={6400}
                    step={200}
                    value={timingControls.scrollDistancePx}
                    onChange={(e) => {
                      const nextTotal = Number(e.target.value);
                      const prevTotal = Math.max(1, timingControls.scrollDistancePx);
                      const ratio = lastFrameRef.current / prevTotal;
                      lastFrameRef.current = Math.round(ratio * nextTotal);
                      setTimingControls((prev) => ({
                        ...prev,
                        scrollDistancePx: nextTotal,
                      }));
                    }}
                    className="accent-[#1C381D]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px]">
                  <span className="flex items-center justify-between text-[#5A6570] font-medium">
                    <span>Layer stagger</span>
                    <span
                      data-testid="scrolly-stagger-value"
                      className="font-mono text-[#11181C] tabular-nums"
                    >
                      {timingControls.stagger.toFixed(1)}×
                    </span>
                  </span>
                  <input
                    type="range"
                    data-testid="scrolly-stagger-slider"
                    aria-label="Layer reveal stagger multiplier"
                    min={0.3}
                    max={1.5}
                    step={0.1}
                    value={timingControls.stagger}
                    onChange={(e) =>
                      setTimingControls((prev) => ({
                        ...prev,
                        stagger: Number(e.target.value),
                      }))
                    }
                    className="accent-[#1C381D]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px]">
                  <span className="flex items-center justify-between text-[#5A6570] font-medium">
                    <span>Play speed</span>
                    <span
                      data-testid="scrolly-speed-value"
                      className="font-mono text-[#11181C] tabular-nums"
                    >
                      {timingControls.speedMultiplier.toFixed(1)}×
                    </span>
                  </span>
                  <input
                    type="range"
                    data-testid="scrolly-speed-slider"
                    aria-label="Auto-play animation speed multiplier"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={timingControls.speedMultiplier}
                    onChange={(e) =>
                      setTimingControls((prev) => ({
                        ...prev,
                        speedMultiplier: Number(e.target.value),
                      }))
                    }
                    className="accent-[#1C381D]"
                  />
                </label>
              </div>

              <button
                type="button"
                data-testid="scrolly-timing-reset-btn"
                onClick={() => {
                  const prevTotal = Math.max(1, timingControls.scrollDistancePx);
                  const ratio = lastFrameRef.current / prevTotal;
                  lastFrameRef.current = Math.round(
                    ratio * DEFAULT_TIMING_CONTROLS.scrollDistancePx
                  );
                  setTimingControls(DEFAULT_TIMING_CONTROLS);
                }}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#5A6570] hover:text-[#11181C] bg-[#FAF9F6] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset Timing</span>
              </button>
            </section>
          )}

          {/* Core Two-Column Sticky SVG Stage + Scroll Narrative Track */}
          <div
            data-tonnina-track
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
          >
            {/* Sticky Single-DOM SVG Stage */}
            <div className="lg:col-span-7 xl:col-span-7 lg:sticky lg:top-2 space-y-2.5">
              <div
                data-testid="scrollytelling-svg-stage"
                className={`rounded-lg border transition-colors ${stageBgClass} overflow-hidden`}
              >
                {/* Stage Top Caption Bar */}
                <div
                  ref={assemblyPopoverRef}
                  className="relative px-3.5 py-2 border-b border-[#E4E6E8]/70 flex items-center justify-between gap-2 text-xs bg-white/95"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold text-[#752C2D] whitespace-nowrap">
                      {snapshot.activeChapter.index}
                    </span>
                    <span className="font-semibold text-[#11181C] truncate">
                      {snapshot.activeChapter.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <StudioTooltip
                      label="How break-apart SVG layers assemble"
                      hint="Click to pin the scroll-assembly breakdown"
                      side="bottom"
                      align="end"
                      disabled={assemblyTooltipOpen}
                    >
                      <button
                        type="button"
                        data-testid="scrolly-assembly-help-btn"
                        aria-expanded={assemblyTooltipOpen}
                        aria-controls="scrolly-assembly-popover"
                        aria-label="How SVG break-apart layers assemble during scroll"
                        onClick={() => setAssemblyTooltipOpen((prev) => !prev)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          assemblyTooltipOpen
                            ? 'bg-[#752C2D] border-[#752C2D] text-white'
                            : 'bg-[#FAF9F6] border-[#D8DCE0] text-[#4B5563] hover:text-[#11181C] hover:border-[#752C2D]'
                        }`}
                      >
                        <HelpCircle className="w-3 h-3" aria-hidden="true" />
                        <span className="hidden sm:inline">How it assembles</span>
                      </button>
                    </StudioTooltip>

                    <span className="hidden sm:inline font-mono text-[11px] text-[#5A6570] whitespace-nowrap">
                      {snapshot.currentFrame} / {choreography.totalFrames}px
                    </span>
                    <div className="flex items-center gap-1 border-l border-[#E4E6E8] pl-2">
                      {(
                        [
                          { id: 'paper', label: 'Paper', bg: '#FAF9F6' },
                          { id: 'white', label: 'White', bg: '#FFFFFF' },
                          { id: 'obsidian', label: 'Dark', bg: '#111315' },
                        ] as const
                      ).map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          aria-label={`${swatch.label} stage backdrop`}
                          aria-pressed={backdropMode === swatch.id}
                          onClick={() => setBackdropMode(swatch.id)}
                          className={`w-4 h-4 rounded-sm border transition-transform ${
                            backdropMode === swatch.id
                              ? 'border-[#752C2D] scale-110'
                              : 'border-[#CBD2D9]'
                          }`}
                          style={{ backgroundColor: swatch.bg }}
                        />
                      ))}
                    </div>
                  </div>

                  {assemblyTooltipOpen && (
                    <div
                      id="scrolly-assembly-popover"
                      role="dialog"
                      aria-label="How SVG break-apart layers assemble on scroll"
                      data-testid="scrolly-assembly-tooltip-popover"
                      className="absolute left-2 right-2 sm:left-auto sm:right-3 top-full mt-1.5 z-30 sm:w-[340px] rounded-lg border border-[#D8DCE0] bg-white p-3 sm:p-3.5 text-left text-[#11181C] shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4E6E8]">
                        <div>
                          <p className="text-xs font-bold text-[#11181C]">
                            How Break-Apart Layers Assemble
                          </p>
                          <p className="text-[10.5px] font-mono text-[#752C2D]">
                            {MOTION_PRESET_OPTIONS.find((p) => p.id === motionPreset)?.label} ·{' '}
                            {choreography.transitions.length} &lt;g id&gt; targets
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label="Close assembly guide"
                          onClick={() => setAssemblyTooltipOpen(false)}
                          className="p-0.5 text-[#5A6570] hover:text-[#11181C] rounded"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <ol className="mt-2 space-y-1.5 sm:space-y-2 text-[10.5px] sm:text-[11px] leading-snug text-[#3F4852]">
                        <li>
                          <strong className="text-[#11181C]">1. One SVG DOM tree:</strong>{' '}
                          Break Apart splits compound paths into individual{' '}
                          <code className="font-mono text-[10px] bg-[#F5F4F0] px-1 rounded">&lt;g id=&quot;...&quot;&gt;</code>{' '}
                          nodes so every piece stays targetable without separate image files.
                        </li>
                        <li>
                          <strong className="text-[#11181C]">2. Keyframe brackets:</strong>{' '}
                          Each scroll tick finds the active start/end frame range for every layer and eases progress from{' '}
                          <code className="font-mono text-[10px] bg-[#F5F4F0] px-1 rounded">0 → 1</code>.
                        </li>
                        <li>
                          <strong className="text-[#11181C]">3. Live interpolation:</strong>{' '}
                          <code className="font-mono text-[10px] bg-[#F5F4F0] px-1 rounded">d3-interpolate</code>{' '}
                          blends <code className="font-mono text-[10px]">translate()</code>,{' '}
                          <code className="font-mono text-[10px]">scale()</code>,{' '}
                          <code className="font-mono text-[10px]">rotate()</code>, and opacity smoothly until every layer locks at center.
                        </li>
                      </ol>

                      <div className="mt-2.5 pt-2 border-t border-[#E4E6E8] flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-mono text-[#5A6570]">
                          Now: {snapshot.currentFrame} / {choreography.totalFrames}px ({snapshot.progressPct}%)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAssemblyTooltipOpen(false);
                            if (artworkId === 'house-of-us') {
                              onLoadHouseOfUsIntoLayers();
                            } else {
                              onOpenActiveLayersForBreakApart();
                            }
                          }}
                          className="font-semibold text-[#752C2D] hover:underline whitespace-nowrap"
                        >
                          Break Apart →
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Single Live <svg> Canvas sized to stay fully visible inside desktop viewport + Debugger */}
                <div className="relative h-[260px] sm:h-[320px] lg:h-[365px] xl:h-[395px] w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden">
                  {/* Subtle drafting crosshair lines */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-1/2 h-px ${
                      backdropMode === 'obsidian' ? 'bg-white/10' : 'bg-[#11181C]/[0.06]'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 left-1/2 w-px ${
                      backdropMode === 'obsidian' ? 'bg-white/10' : 'bg-[#11181C]/[0.06]'
                    }`}
                  />

                  <div
                    ref={svgHostRef}
                    data-testid="scrolly-svg-host"
                    className="scrolly-stage-svg relative w-[78%] h-[78%] flex items-center justify-center"
                    style={stageSvgFilter ? { filter: stageSvgFilter } : undefined}
                    onMouseMove={(e) => {
                      const group = resolveHoveredGroupElement(e.target);
                      const nextId = group?.id ?? null;
                      if (nextId !== hoveredLayerId) {
                        setHoveredLayerId(nextId);
                      }
                    }}
                    onMouseLeave={() => setHoveredLayerId(null)}
                    onClick={(e) => {
                      const group = resolveHoveredGroupElement(e.target);
                      if (!group?.id) {
                        setHighlightedId(null);
                        return;
                      }
                      setHighlightedId((prev) => (prev === group.id ? null : group.id));
                    }}
                    dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
                  />

                  {/* Live Hover Tooltip for individual SVG <g id="..."> layers */}
                  {hoveredLayerDetails ? (
                    <div
                      role="status"
                      aria-live="polite"
                      data-testid="scrolly-layer-hover-tooltip"
                      className="pointer-events-none absolute left-3 bottom-3 z-20 max-w-[260px] rounded-md border border-[#2A2F35] bg-[#11181C]/95 px-2.5 py-2 text-white shadow-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold truncate">
                          {hoveredLayerDetails.label}
                        </span>
                        <span className="font-mono text-[9.5px] text-[#E7C2C2] whitespace-nowrap">
                          {hoveredLayerDetails.opacity}%
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[9.5px] text-[#CBD2D9] truncate">
                        #{hoveredLayerDetails.layerId} · {hoveredLayerDetails.role}
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-[#B8E6C5]">
                        {hoveredLayerDetails.status} ({hoveredLayerDetails.bracket})
                      </p>
                      <p className="mt-0.5 text-[9.5px] text-[#9AA4AE]">
                        {highlightedId === hoveredLayerDetails.layerId
                          ? 'Click again to show all layers'
                          : 'Click layer to isolate on stage'}
                      </p>
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-3 bottom-2.5 text-[10px] font-medium ${
                        backdropMode === 'obsidian' ? 'text-white/55' : 'text-[#68737D]'
                      }`}
                    >
                      Hover any layer to zoom &amp; inspect assembly
                    </div>
                  )}
                </div>

                {/* Tonnina-Style Subtitle Bar & Solid Progress Rule */}
                <div className="bg-white border-t border-[#E4E6E8]">
                  <div className="h-1 w-full bg-[#ECEAE4]">
                    <div
                      data-testid="scrolly-progress-bar"
                      className="h-full bg-[#752C2D] transition-[width] duration-75"
                      style={{ width: `${snapshot.progressPct}%` }}
                    />
                  </div>
                  <div className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        data-testid="scrolly-active-subtitle"
                        className="text-xs font-semibold text-[#11181C] truncate"
                      >
                        {snapshot.activeChapter.subtitle}
                      </p>
                      <p className="text-[10.5px] font-mono text-[#5A6570] truncate">
                        {snapshot.activeChapter.techniqueLabel} ·{' '}
                        {choreography.transitions.length} semantic &lt;g&gt; targets
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => jumpToFrame(0)}
                        title="Reset to exploded frame 0"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#11181C] bg-[#FAF9F6] hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Explode</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToFrame(choreography.totalFrames)}
                        title="Jump to assembled logo"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-[#752C2D] hover:bg-[#5E2324] rounded whitespace-nowrap"
                      >
                        <span>Assemble</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Numbered Chapter Scrubber Strip (01.–06.) */}
              <div
                aria-label="Chapter navigation"
                className="grid grid-cols-3 sm:grid-cols-6 gap-1.5"
              >
                {choreography.chapters.map((chapter) => {
                  const active = snapshot.activeChapter.id === chapter.id;
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      data-testid={`scrolly-chapter-btn-${chapter.index.replace('.', '')}`}
                      onClick={() => jumpToFrame(chapter.focusFrame)}
                      className={`text-left px-2 py-1.5 rounded-md border transition-colors ${
                        active
                          ? 'bg-[#11181C] border-[#11181C] text-white'
                          : 'bg-white border-[#E4E6E8] text-[#4B5563] hover:border-[#752C2D] hover:text-[#11181C]'
                      }`}
                    >
                      <span
                        className={`block font-mono text-[10px] font-bold ${
                          active ? 'text-[#E7C2C2]' : 'text-[#752C2D]'
                        }`}
                      >
                        {chapter.index}
                      </span>
                      <span className="block text-[10.5px] font-medium truncate">
                        {chapter.title.split('·')[0].trim()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Tall Narrative Chapter Cards (Tonnina arrayScreens pattern) */}
            <div className="lg:col-span-5 xl:col-span-5 space-y-6 pb-8">
              {choreography.chapters.map((chapter) => {
                const isActive = snapshot.activeChapter.id === chapter.id;
                return (
                  <article
                    key={chapter.id}
                    data-scene-placeholder={chapter.id}
                    data-testid={`scrolly-chapter-card-${chapter.index.replace('.', '')}`}
                    className={`rounded-lg border p-5 lg:p-6 min-h-[300px] lg:min-h-[390px] flex flex-col justify-between transition-colors ${
                      isActive
                        ? 'bg-white border-[#752C2D]'
                        : 'bg-[#FAF9F6] border-[#E4E6E8] hover:border-[#CBD2D9]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#752C2D]">
                          {chapter.index}
                        </span>
                        <span className="font-mono text-[11px] text-[#5A6570]">
                          {chapter.startFrame}–{chapter.endFrame}px
                        </span>
                      </div>

                      <h2 className="font-display text-xl font-bold text-[#11181C] leading-snug">
                        {chapter.title}
                      </h2>

                      <p className="text-sm text-[#3F4852] leading-relaxed">
                        {chapter.narrative}
                      </p>
                    </div>

                    <div className="pt-5 mt-5 border-t border-[#E4E6E8] space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#11181C]">
                          {isEasyMode ? 'Jump to this stage' : 'Active SVG Targets (click to isolate)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => jumpToFrame(chapter.focusFrame)}
                          className="font-mono text-[#752C2D] hover:underline whitespace-nowrap"
                        >
                          Seek →
                        </button>
                      </div>

                      {!isEasyMode && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                          {chapter.targetIds.map((tid) => {
                            const isHighlighted = highlightedId === tid;
                            return (
                              <button
                                key={tid}
                                type="button"
                                onClick={() =>
                                  setHighlightedId((prev) => (prev === tid ? null : tid))
                                }
                                className={`font-mono text-[11px] underline decoration-dotted underline-offset-2 transition-colors ${
                                  isHighlighted
                                    ? 'text-[#752C2D] font-bold decoration-solid'
                                    : 'text-[#4B5563] hover:text-[#11181C]'
                                }`}
                              >
                                #{tid}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Front-End Designer Code & Workflow Showcase (Pro) or Simple Export Card (Easy) */}
          <section
            ref={codeSectionRef}
            data-testid="scrolly-code-showcase"
            className="rounded-lg border border-[#E4E6E8] bg-white overflow-hidden"
          >
            {isEasyMode ? (
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <h2 className="font-display text-lg font-bold text-[#11181C]">
                    Download Interactive HTML Website
                  </h2>
                  <p className="text-xs text-[#5A6570] leading-relaxed">
                    Export a single self-contained <code className="font-mono text-[11px]">.html</code> file using your current <strong>{MOTION_PRESET_OPTIONS.find((p) => p.id === motionPreset)?.label}</strong> preset—ready to open locally or upload straight to your web host. Switch to <strong>Pro</strong> in the header to view GSAP, d3-interpolate, and CSS code.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onExportStandaloneHtml && (
                    <button
                      type="button"
                      data-testid="scrolly-easy-export-html-btn"
                      onClick={handleExportHtmlSite}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#752C2D] hover:bg-[#5E2324] rounded-md transition-colors whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download HTML Site (.html)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportCurrentLayeredSvg}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export Layered SVG</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
            <div className="px-5 py-4 border-b border-[#E4E6E8] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#11181C]">
                  Drop-In Scroll Controller Code
                </h2>
                <p className="text-xs text-[#5A6570] mt-0.5">
                  Every snippet targets the exact{' '}
                  <code className="font-mono text-[11px] text-[#11181C]">&lt;g id=&quot;...&quot;&gt;</code>{' '}
                  groups from your selected artwork—zero renaming required.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  role="tablist"
                  aria-label="Scroll controller syntax"
                  className="inline-flex border border-[#D8DCE0] rounded-md bg-[#FAF9F6] p-0.5"
                >
                  {CONTROLLER_OPTIONS.map((opt) => {
                    const active = controller === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-testid={`scrolly-controller-${opt.id}`}
                        onClick={() => setController(opt.id)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#11181C] text-white'
                            : 'text-[#5A6570] hover:text-[#11181C]'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="scrolly-copy-code-btn"
                  onClick={handleCopySnippet}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors whitespace-nowrap"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Snippet</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 bg-[#14171A] text-[#E6E9EC] p-4 lg:p-5 overflow-x-auto max-h-[380px] overflow-y-auto">
                <pre className="font-mono text-[11.5px] leading-relaxed whitespace-pre">
                  <code>{codeSnippet}</code>
                </pre>
              </div>

              <div className="lg:col-span-4 p-5 bg-[#FAF9F6] border-t lg:border-t-0 lg:border-l border-[#E4E6E8] flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#11181C]">
                    {CONTROLLER_OPTIONS.find((o) => o.id === controller)?.label}
                  </p>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    {CONTROLLER_OPTIONS.find((o) => o.id === controller)?.summary}
                  </p>

                  <div className="pt-3 border-t border-[#DFDBD3] space-y-2 text-xs text-[#3F4852] leading-relaxed">
                    <p className="font-semibold text-[#11181C]">
                      Why Break Apart + Export Layered SVG matters
                    </p>
                    <p>
                      To animate individual shapes—like each letter in{' '}
                      <strong>HOUSE OF US</strong> or the four windowpanes—open the mark in{' '}
                      <strong>Layers</strong>, click <strong>Break Apart</strong>, delete any stray
                      flecks, then choose <strong>Export Layered SVG (.svg)</strong> so every piece
                      stays targetable inside one DOM tree.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {onExportStandaloneHtml && (
                    <button
                      type="button"
                      onClick={handleExportHtmlSite}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 text-xs font-semibold text-white bg-[#752C2D] hover:bg-[#5E2324] rounded-md transition-colors whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Export HTML Website (.html)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (artworkId === 'house-of-us') {
                        onLoadHouseOfUsIntoLayers();
                      } else {
                        onOpenActiveLayersForBreakApart();
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 text-xs font-semibold text-[#11181C] bg-white hover:bg-[#ECEAE4] border border-[#D8DCE0] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#752C2D]" aria-hidden="true" />
                    <span>Open in Layers &amp; Break Apart</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCurrentLayeredSvg}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-2 text-xs font-semibold text-white bg-[#1C381D] hover:bg-[#152B16] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export Layered SVG (.svg)</span>
                  </button>
                  <a
                    href="https://github.com/albinotonnina/albinotonnina.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-[#5A6570] hover:text-[#11181C] pt-1"
                  >
                    <span>Reference: albinotonnina/albinotonnina.com</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
              </>
            )}
          </section>
        </div>
      </div>

      {/* Tonnina Animation Debugger Drawer (Ctrl/Cmd + D) */}
      {!isEasyMode && debuggerOpen && (
        <aside
          data-testid="tonnina-animation-debugger"
          aria-label="Animation Debugger"
          className="border-t-2 border-[#752C2D] bg-[#14171A] text-[#F1F3F5] px-4 lg:px-6 py-2 shrink-0 max-h-[224px] flex flex-col gap-1.5 mb-[60px] md:mb-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E7B7B8] shrink-0" aria-hidden="true" />
              <span className="font-mono text-[11.5px] font-bold text-white whitespace-nowrap">
                Animation Debugger (Ctrl/Cmd+D)
              </span>
              <span className="font-mono text-[11px] text-[#B8C0C8] whitespace-nowrap">
                frame: <strong className="text-white">{snapshot.currentFrame}</strong> /{' '}
                {choreography.totalFrames}px ({snapshot.progressPct}%)
              </span>
            </div>

            <div className="flex items-center gap-2 flex-1 max-w-md min-w-[180px]">
              <input
                type="range"
                data-testid="scrolly-debugger-scrubber"
                aria-label="Scrub scroll frame"
                min={0}
                max={choreography.totalFrames}
                step={10}
                value={snapshot.currentFrame}
                onChange={(e) => jumpToFrame(Number(e.target.value), false)}
                className="w-full accent-[#752C2D]"
              />
              <button
                type="button"
                onClick={() => setDebuggerOpen(false)}
                className="text-[11px] font-mono text-[#B8C0C8] hover:text-white whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>

          <div className="overflow-y-auto overflow-x-auto border border-[#2A2F35] rounded">
            <table className="w-full text-left font-mono text-[10px]">
              <thead className="bg-[#1C2024] text-[#9AA4AE] sticky top-0">
                <tr>
                  <th className="px-2 py-1 font-semibold">Selector</th>
                  <th className="px-2 py-1 font-semibold">Bracket</th>
                  <th className="px-2 py-1 font-semibold">Opacity</th>
                  <th className="px-2 py-1 font-semibold">Computed Transform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#22272C]">
                {Object.values(snapshot.styles).map((st) => (
                  <tr
                    key={st.selector}
                    onClick={() =>
                      setHighlightedId((prev) => (prev === st.layerId ? null : st.layerId))
                    }
                    className={`cursor-pointer transition-colors ${
                      st.isActive ? 'bg-[#2E1A1B] text-white' : 'hover:bg-[#1C2024] text-[#C8D0D8]'
                    }`}
                  >
                    <td className="px-2 py-0.5 whitespace-nowrap">
                      {st.selector}
                    </td>
                    <td className="px-2 py-0.5 whitespace-nowrap text-[#9AA4AE]">
                      {st.activeKeyframe}
                      {st.nextKeyframe !== null ? ` → ${st.nextKeyframe}` : ' (locked)'}
                    </td>
                    <td className="px-2 py-0.5 whitespace-nowrap">
                      {st.opacity.toFixed(2)} ({st.display})
                    </td>
                    <td className="px-2 py-0.5 whitespace-nowrap text-[#B8E6C5]">
                      {st.transform}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </aside>
      )}
    </main>
  );
}
