import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, Camera, ChevronDown, ChevronUp, Box } from 'lucide-react';
import {
  bakeSvgToDecalTexture,
  buildProceduralMockup,
  detectSoftwareGl,
  type Mockup3DModelId,
} from '../utils/mockup3dScene';

export interface Mockup3DViewportProps {
  compiledSvg: string;
  brandName: string;
  accentHex?: string;
  initialModel?: Mockup3DModelId;
  initialShade?: string;
}

const MODEL_OPTIONS: Array<{ id: Mockup3DModelId; label: string }> = [
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'tumbler', label: 'Tumbler' },
  { id: 'tote', label: 'Tote Bag' },
];

const SHADE_SWATCHES: Array<{ id: string; label: string; hex: string }> = [
  { id: 'obsidian', label: 'Obsidian', hex: '#1B1F24' },
  { id: 'ecru', label: 'Ecru', hex: '#EAE3D6' },
  { id: 'marine', label: 'Marine', hex: '#113A78' },
  { id: 'forest', label: 'Forest', hex: '#1C381D' },
  { id: 'burgundy', label: 'Burgundy', hex: '#6F1B20' },
];

export const Mockup3DViewport: React.FC<Mockup3DViewportProps> = ({
  compiledSvg,
  brandName,
  accentHex = '#19E660',
  initialModel = 'hoodie',
  initialShade = '#1B1F24',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const autoRotateRef = useRef(false);

  const [modelId, setModelId] = useState<Mockup3DModelId>(initialModel);
  const [shadeHex, setShadeHex] = useState<string>(initialShade);
  const [autoRotate, setAutoRotate] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 1.8;
    }
    requestRenderRef.current();
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context. Use 2D HD mockup mode instead.');
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Scene & lighting matched to fabric contrast so light garments pop clearly
    const scene = new THREE.Scene();
    const shadeColor = new THREE.Color(shadeHex);
    const shadeLuma = 0.2126 * shadeColor.r + 0.7152 * shadeColor.g + 0.0722 * shadeColor.b;
    const isLightGarment = shadeLuma > 0.55;
    const bgHex = isLightGarment ? '#BFC7CE' : '#E6EAEE';
    const floorHex = isLightGarment ? '#B3BCC4' : '#DCE2E7';

    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 10, 22);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = isLightGarment ? 0.58 : 0.72;

    const hemiLight = new THREE.HemisphereLight('#F4F8FF', isLightGarment ? '#8E98A2' : '#C4BEB5', isLightGarment ? 0.72 : 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF6E8', isLightGarment ? 1.85 : 2.1);
    keyLight.position.set(4.5, 6.2, 4.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.5;
      keyLight.shadow.camera.right = 3.5;
      keyLight.shadow.camera.top = 3.5;
      keyLight.shadow.camera.bottom = -1;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#CBE0FF', isLightGarment ? 0.9 : 0.7);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);

    // Seamless matte studio floor receiving contact shadow
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorHex,
      roughness: 0.94,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0.55, 1.95, 6.45);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.05, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.8;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.8;
    controls.update();
    controlsRef.current = controls;

    // Build initial procedural model & bake live SVG texture
    let built = buildProceduralMockup(modelId, shadeHex, accentHex, null);
    scene.add(built.group);

    let activeTexture: THREE.CanvasTexture | null = null;
    bakeSvgToDecalTexture(compiledSvg, renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 512 : 1024)
      .then((tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        activeTexture = tex;
        built.decalMaterials.forEach((m) => {
          m.map = tex;
          m.needsUpdate = true;
        });
        setIsReady(true);
        requestRender();
      })
      .catch(() => {
        if (!disposed) setIsReady(true);
      });

    let rafId = 0;
    let needsRender = true;
    const drawFrame = () => {
      rafId = 0;
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
      if (autoRotateRef.current) {
        needsRender = true;
      }
      if (needsRender) {
        needsRender = false;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      needsRender = true;
      if (!rafId) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    const handleResize = () => {
      if (disposed || !mountRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 320);
      const h = Math.max(mountRef.current.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Paint initial frame synchronously
    renderer.render(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      activeTexture?.dispose();
      built.decalMaterials.forEach((m) => m.dispose());
      built.bodyMaterials.forEach((m) => m.dispose());
      floor.geometry.dispose();
      floorMat.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      rendererRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [modelId, shadeHex, accentHex, compiledSvg]);

  const handleResetView = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(0.55, 1.95, 6.45);
    controlsRef.current.target.set(0, 1.05, 0);
    controlsRef.current.update();
    requestRenderRef.current();
  };

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    requestRenderRef.current();
    const dataUrl = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-3d-${modelId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (webglError) {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center rounded-xl border border-[#DCE1E5] bg-[#F3F5F7] p-8 text-center">
        <Box className="mb-3 h-10 w-10 text-[#6B7680]" />
        <h3 className="text-base font-semibold text-[#11181C]">3D Preview Unavailable</h3>
        <p className="mt-1 max-w-sm text-sm text-[#5B6670]">{webglError}</p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#D4DAE0] bg-[#E8ECEF]">
      {/* Canvas Stage */}
      <div ref={mountRef} className="relative h-full w-full flex-1 cursor-grab active:cursor-grabbing" />

      {!isReady && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-[#374151] shadow-sm">
          Applying live artwork texture...
        </div>
      )}

      {/* Subtle corner drag hint (non-pulsating, solid opaque fill) */}
      <div className="pointer-events-none absolute top-3 right-3 rounded-md border border-[#CFD6DC] bg-[#F7F9FA] px-2.5 py-1 text-[11px] font-medium text-[#4B5563]">
        Drag to orbit · Scroll to zoom
      </div>

      {/* Collapsible bottom dock (zero backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 z-10 w-max max-w-[calc(100%-24px)] -translate-x-1/2">
        <div className="overflow-hidden rounded-xl border border-[#CBD2D9] bg-[#FFFFFF] shadow-md">
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E9EC] px-3 py-2">
            <span className="text-[11px] font-semibold tracking-wide text-[#374151] uppercase whitespace-nowrap">
              3D Studio · {modelId}
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#4B5563] hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
            >
              {controlsOpen ? (
                <>
                  Hide <span className="hidden sm:inline">Controls</span> <ChevronDown className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Controls <ChevronUp className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>

          {controlsOpen && (
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 px-3 py-2.5">
              {/* Model Switcher */}
              <div className="flex items-center gap-1 rounded-lg bg-[#F1F4F7] p-0.5 shrink-0">
                {MODEL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setModelId(opt.id)}
                    className={`min-h-[36px] md:min-h-0 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      modelId === opt.id
                        ? 'bg-[#11181C] text-white'
                        : 'text-[#4B5563] hover:text-[#11181C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Shade Swatches */}
              <div className="flex items-center gap-2 shrink-0">
                {SHADE_SWATCHES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    title={s.label}
                    aria-label={`Set 3D shade ${s.label}`}
                    onClick={() => setShadeHex(s.hex)}
                    className={`h-6 w-6 rounded-full border transition-transform ${
                      shadeHex === s.hex
                        ? 'scale-110 border-[#11181C] ring-2 ring-[#11181C]/30'
                        : 'border-[#B8C0C8]'
                    }`}
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 sm:border-l sm:border-[#E2E6EA] sm:pl-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`min-h-[36px] md:min-h-0 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    autoRotate
                      ? 'border-[#11181C] bg-[#11181C] text-white'
                      : 'border-[#D0D7DE] bg-white text-[#374151] hover:bg-[#F3F5F7]'
                  }`}
                >
                  {autoRotate ? 'Stop Spin' : 'Auto-Spin'}
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset Camera"
                  className="inline-flex items-center gap-1 min-h-[36px] md:min-h-0 rounded-md border border-[#D0D7DE] bg-white px-2.5 py-1 text-xs font-medium text-[#374151] hover:bg-[#F3F5F7] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <button
                  type="button"
                  onClick={handleSnapshot}
                  title="Download PNG Snapshot"
                  className="inline-flex items-center gap-1 min-h-[36px] md:min-h-0 rounded-md bg-[#11181C] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#243038] whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5" /> PNG
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
