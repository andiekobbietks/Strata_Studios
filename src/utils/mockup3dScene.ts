/**
 * Procedural composite Three.js mockup builders (Hoodie, Insulated Tumbler, Canvas Tote)
 * adhering to physically plausible PBR roughness deltas, SRGBColorSpace high-anisotropy
 * logo decal textures, polygonOffset layering, and bottom-center pivot grounding.
 */

import * as THREE from 'three';

export type Mockup3DModelId = 'hoodie' | 'tumbler' | 'tote';

export interface Mockup3DBuildResult {
  group: THREE.Group;
  decalMaterials: THREE.MeshStandardMaterial[];
  bodyMaterials: THREE.Material[];
  boundingSize: THREE.Vector3;
}

export function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    return /SwiftShader|llvmpipe|Software|WARP/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function createFabricBumpTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const wave = Math.sin(x * 0.85) * Math.cos(y * 0.85);
        const shade = Math.round(128 + wave * 24 + ((x + y) % 4 === 0 ? 10 : -8));
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

export async function bakeSvgToDecalTexture(
  svgString: string,
  maxAnisotropy: number,
  size = 1024
): Promise<THREE.CanvasTexture> {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not bake SVG decal texture.'));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);
      const iw = img.naturalWidth || 800;
      const ih = img.naturalHeight || 640;
      const scale = Math.min((size * 0.9) / iw, (size * 0.9) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    texture.needsUpdate = true;
    return texture;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function buildProceduralMockup(
  modelId: Mockup3DModelId,
  shadeHex: string,
  accentHex: string,
  decalTexture: THREE.Texture | null
): Mockup3DBuildResult {
  const group = new THREE.Group();
  const bodyMaterials: THREE.Material[] = [];
  const decalMaterials: THREE.MeshStandardMaterial[] = [];

  const fabricBump = createFabricBumpTexture(256);

  const decalMat = new THREE.MeshStandardMaterial({
    map: decalTexture ?? null,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
  decalMaterials.push(decalMat);

  if (modelId === 'hoodie') {
    const fleeceMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shadeHex),
      roughness: 0.88,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.015,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shadeHex).multiplyScalar(0.82),
      roughness: 0.94,
      metalness: 0.0,
      bumpMap: fabricBump,
      bumpScale: 0.022,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shadeHex).multiplyScalar(0.72),
      roughness: 0.92,
      metalness: 0.0,
    });
    const accentLiningMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.8,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const cordMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shadeHex).multiplyScalar(0.92),
      roughness: 0.9,
      metalness: 0.0,
    });
    const agletMat = new THREE.MeshStandardMaterial({
      color: '#B8C2CC',
      roughness: 0.22,
      metalness: 0.9,
    });
    bodyMaterials.push(fleeceMat, ribMat, seamMat, accentLiningMat, cordMat, agletMat);

    // 1. Sculpted rounded beveled torso
    const torsoShape = new THREE.Shape();
    torsoShape.moveTo(-0.62, 0.22);
    torsoShape.lineTo(0.62, 0.22);
    torsoShape.quadraticCurveTo(0.76, 0.24, 0.78, 0.42);
    torsoShape.lineTo(0.86, 1.56);
    torsoShape.quadraticCurveTo(0.86, 1.94, 0.56, 2.02);
    torsoShape.lineTo(0.28, 2.06);
    torsoShape.quadraticCurveTo(0, 1.88, -0.28, 2.06);
    torsoShape.lineTo(-0.56, 2.02);
    torsoShape.quadraticCurveTo(-0.86, 1.94, -0.86, 1.56);
    torsoShape.lineTo(-0.78, 0.42);
    torsoShape.quadraticCurveTo(-0.76, 0.24, -0.62, 0.22);

    const torsoGeo = new THREE.ExtrudeGeometry(torsoShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.08,
      bevelSegments: 6,
      curveSegments: 20,
    });
    torsoGeo.translate(0, 0, -0.14);
    const torso = new THREE.Mesh(torsoGeo, fleeceMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    group.add(torso);

    // 2. Tapered ribbed waist hem (flush beneath torso)
    const hemShape = new THREE.Shape();
    hemShape.moveTo(-0.64, 0.04);
    hemShape.lineTo(0.64, 0.04);
    hemShape.quadraticCurveTo(0.72, 0.06, 0.73, 0.16);
    hemShape.lineTo(0.72, 0.28);
    hemShape.lineTo(-0.72, 0.28);
    hemShape.lineTo(-0.73, 0.16);
    hemShape.quadraticCurveTo(-0.72, 0.06, -0.64, 0.04);

    const hemGeo = new THREE.ExtrudeGeometry(hemShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.05,
      bevelSegments: 4,
    });
    hemGeo.translate(0, 0, -0.13);
    const hem = new THREE.Mesh(hemGeo, ribMat);
    hem.castShadow = true;
    hem.receiveShadow = true;
    group.add(hem);

    // 3. Sculpted trapezoidal kangaroo pocket with subtle bevel
    const pocketShape = new THREE.Shape();
    pocketShape.moveTo(-0.46, 0.42);
    pocketShape.lineTo(0.46, 0.42);
    pocketShape.lineTo(0.48, 0.62);
    pocketShape.quadraticCurveTo(0.42, 0.74, 0.34, 0.84);
    pocketShape.lineTo(-0.34, 0.84);
    pocketShape.quadraticCurveTo(-0.42, 0.74, -0.48, 0.62);
    pocketShape.closePath();

    const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    const pocket = new THREE.Mesh(pocketGeo, fleeceMat);
    pocket.position.set(0, 0, 0.265);
    pocket.castShadow = true;
    pocket.receiveShadow = true;
    group.add(pocket);

    // Subtle pocket seam accent strip
    const pocketSeam = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.015, 0.012), seamMat);
    pocketSeam.position.set(0, 0.845, 0.315);
    group.add(pocketSeam);

    // 4. Connected shoulder caps + gently angled tapered sleeves + ribbed cuffs
    const makeSleeve = (side: -1 | 1) => {
      const sleeveGroup = new THREE.Group();
      sleeveGroup.position.set(side * 0.85, 1.66, 0.0);
      sleeveGroup.rotation.z = side * 0.22;

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), fleeceMat);
      shoulder.scale.set(1.0, 0.92, 0.9);
      shoulder.castShadow = true;
      shoulder.receiveShadow = true;
      sleeveGroup.add(shoulder);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 1.24, 24), fleeceMat);
      sleeve.position.y = -0.62;
      sleeve.scale.set(1.0, 1.0, 0.9);
      sleeve.castShadow = true;
      sleeve.receiveShadow = true;
      sleeveGroup.add(sleeve);

      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.14, 0.16, 24), ribMat);
      cuff.position.y = -1.28;
      cuff.scale.set(1.0, 1.0, 0.9);
      cuff.castShadow = true;
      sleeveGroup.add(cuff);

      group.add(sleeveGroup);
    };
    makeSleeve(-1);
    makeSleeve(1);

    // 5. Layered draped hood shell + deep recessed collar + subtle lining arc
    const hoodOuter = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.65),
      fleeceMat
    );
    hoodOuter.position.set(0, 2.02, -0.1);
    hoodOuter.rotation.x = -0.44;
    hoodOuter.scale.set(1.06, 0.98, 1.12);
    hoodOuter.castShadow = true;
    hoodOuter.receiveShadow = true;
    group.add(hoodOuter);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.095, 16, 32), ribMat);
    collarRing.position.set(0, 1.98, 0.02);
    collarRing.rotation.x = Math.PI * 0.42;
    collarRing.scale.set(1.05, 0.92, 1.0);
    collarRing.castShadow = true;
    group.add(collarRing);

    const neckOpening = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.18, 24), seamMat);
    neckOpening.position.set(0, 2.01, -0.02);
    neckOpening.scale.set(1.05, 1.0, 0.88);
    group.add(neckOpening);

    const hoodLining = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.036, 10, 28, Math.PI * 1.15),
      accentLiningMat
    );
    hoodLining.position.set(0, 2.03, 0.04);
    hoodLining.rotation.x = Math.PI * 0.4;
    hoodLining.rotation.z = -Math.PI * 0.075;
    group.add(hoodLining);

    // 6. Short flanking drawstrings resting above/outside the chest logo zone
    [-0.28, 0.28].forEach((x) => {
      const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.008, 8, 16), agletMat);
      eyelet.position.set(x * 0.88, 1.94, 0.268);
      group.add(eyelet);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.21, 10), cordMat);
      cord.position.set(x, 1.82, 0.298);
      cord.rotation.z = x > 0 ? 0.12 : -0.12;
      cord.castShadow = true;
      group.add(cord);

      const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.015, 0.048, 10), agletMat);
      aglet.position.set(x + (x > 0 ? 0.014 : -0.014), 1.7, 0.298);
      aglet.rotation.z = x > 0 ? 0.12 : -0.12;
      group.add(aglet);
    });

    // 7. Front & Back woven logo print decals (centered cleanly in chest print zone)
    const frontDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.74), decalMat);
    frontDecal.position.set(0, 1.24, 0.296);
    group.add(frontDecal);

    const backDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.84), decalMat);
    backDecal.position.set(0, 1.3, -0.296);
    backDecal.rotation.y = Math.PI;
    group.add(backDecal);
  } else if (modelId === 'tumbler') {
    const matteCoatMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shadeHex),
      roughness: 0.48,
      metalness: 0.35,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#CFD4DC',
      roughness: 0.2,
      metalness: 0.94,
    });
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: '#1C2026',
      roughness: 0.28,
      metalness: 0.05,
      transmission: 0.15,
      transparent: true,
      opacity: 0.92,
    });
    const sealMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.6,
      metalness: 0.05,
    });
    bodyMaterials.push(matteCoatMat, steelMat, lidMat, sealMat);

    // Tapered insulated body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 2.05, 48), matteCoatMat);
    body.position.y = 1.12;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Brushed steel base ring
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.465, 0.44, 0.14, 48), steelMat);
    base.position.y = 0.07;
    base.castShadow = true;
    group.add(base);

    // Brushed steel top rim
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.625, 0.62, 0.2, 48), steelMat);
    rim.position.y = 2.24;
    group.add(rim);

    // Accent gasket ring
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.615, 0.024, 12, 48), sealMat);
    gasket.position.y = 2.34;
    gasket.rotation.x = Math.PI / 2;
    group.add(gasket);

    // Lid + sipper latch
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.16, 48), lidMat);
    lid.position.y = 2.42;
    lid.castShadow = true;
    group.add(lid);

    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.36), sealMat);
    latch.position.set(0, 2.52, 0.18);
    group.add(latch);

    // Curved front logo wrap decal
    const wrapGeo = new THREE.CylinderGeometry(
      0.59,
      0.52,
      0.86,
      32,
      1,
      true,
      -Math.PI * 0.32,
      Math.PI * 0.64
    );
    const wrap = new THREE.Mesh(wrapGeo, decalMat);
    wrap.position.y = 1.28;
    group.add(wrap);
  } else {
    // Tote / Carry Bag (sculpted beveled gusset silhouette)
    const canvasMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shadeHex),
      roughness: 0.92,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.018,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.8,
      metalness: 0.04,
    });
    const hardwareMat = new THREE.MeshStandardMaterial({
      color: '#C8CED6',
      roughness: 0.22,
      metalness: 0.9,
    });
    bodyMaterials.push(canvasMat, strapMat, hardwareMat);

    const bagShape = new THREE.Shape();
    bagShape.moveTo(-0.76, 0.1);
    bagShape.lineTo(0.76, 0.1);
    bagShape.quadraticCurveTo(0.88, 0.14, 0.9, 0.28);
    bagShape.lineTo(0.96, 1.8);
    bagShape.lineTo(-0.96, 1.8);
    bagShape.lineTo(-0.9, 0.28);
    bagShape.quadraticCurveTo(-0.88, 0.14, -0.76, 0.1);

    const bagGeo = new THREE.ExtrudeGeometry(bagShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.05,
      bevelSegments: 5,
    });
    bagGeo.translate(0, 0, -0.18);
    const body = new THREE.Mesh(bagGeo, canvasMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Reinforced base band
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 0.56), strapMat);
    base.position.y = 0.12;
    base.castShadow = true;
    group.add(base);

    // Woven front & back handles
    [-0.22, 0.22].forEach((z) => {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.052, 12, 32, Math.PI), strapMat);
      handle.position.set(0, 1.82, z);
      handle.castShadow = true;
      group.add(handle);

      [-0.46, 0.46].forEach((x) => {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12), hardwareMat);
        rivet.position.set(x, 1.72, z + (z > 0 ? 0.06 : -0.06));
        rivet.rotation.x = Math.PI / 2;
        group.add(rivet);
      });
    });

    // Front & back decal prints
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.02), decalMat);
    front.position.set(0, 1.02, 0.296);
    group.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.02), decalMat);
    back.position.set(0, 1.02, -0.296);
    back.rotation.y = Math.PI;
    group.add(back);
  }

  // Ensure exact bottom-center pivot grounding
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  box.getSize(size);
  group.position.y -= box.min.y;

  return { group, decalMaterials, bodyMaterials, boundingSize: size };
}
