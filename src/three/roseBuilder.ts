import * as THREE from 'three';

export interface ArticulatedPetal {
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  whorl: number; // 0 = deepest purple core ... 4 = grand soft-pink outer guard
  closedRadius: number;
  openRadius: number;
  closedY: number;
  openY: number;
  closedTilt: number;
  openTilt: number;
  openStart: number; // seconds into 3D phase
  openDuration: number;
  baseRoll: number;
  swayPhase: number;
  swayAmp: number;
}

export interface ArticulatedSepal {
  pivot: THREE.Group;
  closedTilt: number;
  openTilt: number;
  swayPhase: number;
}

export interface ArticulatedLeaf {
  pivot: THREE.Group;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  targetScale: number;
  emergeStart: number;
  emergeDuration: number;
  swayPhase: number;
}

export interface FloatingPetal3D {
  mesh: THREE.Mesh;
  radius: number;
  angle: number;
  angularSpeed: number;
  yBase: number;
  yAmp: number;
  ySpeed: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  phase: number;
  baseScale: number;
}

export interface RoseAssembly {
  root: THREE.Group;
  bloomHead: THREE.Group;
  stemGeo: THREE.TubeGeometry;
  stemTotalIndices: number;
  receptacleMesh: THREE.Mesh;
  petals: ArticulatedPetal[];
  sepals: ArticulatedSepal[];
  leaves: ArticulatedLeaf[];
  floatingPetals: FloatingPetal3D[];
  glowParticles: THREE.Points;
  particleBasePositions: Float32Array;
  rippleUniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
  };
  haloGroup: THREE.Group;
  haloUniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
  };
  haloOuterUniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
  };
  haloSparkles: THREE.Points;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates crisp, fast-building 512x512 botanical velvet color, radial vein bump,
 * and glistening micro-dewdrop textures matching the attached 6-panel storyboard:
 *   Whorl 0 (Innermost core): Deep rich royal violet-purple
 *   Whorl 1 (Inner-mid):      Royal purple flowing into vivid orchid-magenta
 *   Whorl 2 (Mid):            Amethyst-magenta transitioning into rose pink
 *   Whorl 3 (Outer-mid):      Vibrant rose-pink with luminous blush rim
 *   Whorl 4 (Outer guard):    Lush soft pink with warm backlit frosted edges
 */
function createPetalTextures(
  whorl: number,
  maxAnisotropy: number
): { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const rand = seededRandom(4109 + whorl * 791);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  // Vertical gradient: y=size is petal base (v=0), y=0 is petal upper lip (v=1)
  const grad = ctx.createLinearGradient(0, size, 0, 0);
  if (whorl === 0) {
    grad.addColorStop(0.0, '#18022e');
    grad.addColorStop(0.24, '#3d096b');
    grad.addColorStop(0.56, '#6e17a3');
    grad.addColorStop(0.82, '#9d2fcb');
    grad.addColorStop(0.95, '#cf6aea');
    grad.addColorStop(1.0, '#f5c7ff');
  } else if (whorl === 1) {
    grad.addColorStop(0.0, '#230440');
    grad.addColorStop(0.22, '#531082');
    grad.addColorStop(0.54, '#8d24b3');
    grad.addColorStop(0.8, '#c445c6');
    grad.addColorStop(0.94, '#ec84de');
    grad.addColorStop(1.0, '#ffd9f5');
  } else if (whorl === 2) {
    grad.addColorStop(0.0, '#36084a');
    grad.addColorStop(0.24, '#7f1b80');
    grad.addColorStop(0.54, '#c6379e');
    grad.addColorStop(0.78, '#ed65b9');
    grad.addColorStop(0.94, '#fb9ed4');
    grad.addColorStop(1.0, '#ffe4f4');
  } else if (whorl === 3) {
    grad.addColorStop(0.0, '#4d0e4f');
    grad.addColorStop(0.22, '#a62781');
    grad.addColorStop(0.5, '#e251a5');
    grad.addColorStop(0.76, '#f780c2');
    grad.addColorStop(0.93, '#ffb5de');
    grad.addColorStop(1.0, '#ffecf7');
  } else {
    grad.addColorStop(0.0, '#5a134e');
    grad.addColorStop(0.2, '#bc378c');
    grad.addColorStop(0.48, '#ee68b2');
    grad.addColorStop(0.75, '#fb96ce');
    grad.addColorStop(0.92, '#ffc4e5');
    grad.addColorStop(1.0, '#fff2f9');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const shoulderShade = ctx.createRadialGradient(
    size * 0.5,
    size * 0.42,
    size * 0.08,
    size * 0.5,
    size * 0.48,
    size * 0.56
  );
  if (whorl <= 1) {
    shoulderShade.addColorStop(0, 'rgba(196, 98, 245, 0.22)');
    shoulderShade.addColorStop(0.65, 'rgba(92, 16, 138, 0.08)');
    shoulderShade.addColorStop(1, 'rgba(22, 2, 42, 0.3)');
  } else {
    shoulderShade.addColorStop(0, 'rgba(255, 208, 236, 0.25)');
    shoulderShade.addColorStop(0.65, 'rgba(232, 85, 168, 0.08)');
    shoulderShade.addColorStop(1, 'rgba(66, 9, 60, 0.24)');
  }
  ctx.fillStyle = shoulderShade;
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Delicate curved branching botanical veins
  const veinCount = 40;
  for (let i = 0; i < veinCount; i++) {
    const t = i / (veinCount - 1) - 0.5;
    const startX = size * (0.5 + t * 0.16);
    const cpX = size * (0.5 + t * 0.74 + (rand() - 0.5) * 0.03);
    const cpY = size * (0.54 - Math.abs(t) * 0.16);
    const endX = size * (0.5 + t * 1.18);
    const endY = size * (0.02 + Math.abs(t) * 0.14);

    ctx.beginPath();
    ctx.moveTo(startX, size);
    ctx.quadraticCurveTo(cpX, cpY, endX, endY);
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(255, 236, 250, 0.12)' : 'rgba(54, 6, 62, 0.14)';
    ctx.lineWidth = 0.9 + (1 - Math.abs(t) * 2) * 0.8;
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(startX, size);
    bCtx.quadraticCurveTo(cpX, cpY, endX, endY);
    bCtx.strokeStyle =
      i % 2 === 0 ? 'rgba(232, 232, 232, 0.24)' : 'rgba(52, 52, 52, 0.22)';
    bCtx.lineWidth = 1.25;
    bCtx.stroke();
  }

  // Fine velvety cellular sheen micro-grain
  for (let i = 0; i < 1000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.2;
    bCtx.fillStyle =
      rand() > 0.5 ? 'rgba(210,210,210,0.07)' : 'rgba(48,48,48,0.07)';
    bCtx.fillRect(x, y, r, r);
  }

  // Luminous frosted rim highlight along upper curled petal lip
  const rimGrad = ctx.createLinearGradient(0, 0, 0, size * 0.11);
  rimGrad.addColorStop(0, 'rgba(255, 245, 253, 0.44)');
  rimGrad.addColorStop(0.55, 'rgba(255, 214, 240, 0.15)');
  rimGrad.addColorStop(1, 'rgba(255, 214, 240, 0)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, size, size * 0.11);

  // Storyboard-faithful micro-dewdrops painted with crisp specular bead & drop shadow
  const dewCount = whorl >= 2 ? 26 : 12;
  for (let d = 0; d < dewCount; d++) {
    const dx = size * (0.14 + rand() * 0.72);
    const dy = size * (0.08 + rand() * 0.58);
    const rad = 1.6 + rand() * (whorl >= 3 ? 3.8 : 2.6);

    ctx.beginPath();
    ctx.arc(dx + rad * 0.15, dy + rad * 0.35, rad * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34, 4, 44, 0.3)';
    ctx.fill();

    const dropGrad = ctx.createRadialGradient(
      dx - rad * 0.28,
      dy - rad * 0.28,
      rad * 0.1,
      dx,
      dy,
      rad
    );
    dropGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    dropGrad.addColorStop(0.34, 'rgba(255, 224, 246, 0.44)');
    dropGrad.addColorStop(0.75, 'rgba(180, 75, 165, 0.16)');
    dropGrad.addColorStop(1, 'rgba(255, 215, 245, 0.56)');
    ctx.beginPath();
    ctx.arc(dx, dy, rad, 0, Math.PI * 2);
    ctx.fillStyle = dropGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(dx - rad * 0.32, dy - rad * 0.32, Math.max(0.65, rad * 0.26), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();

    const bGrad = bCtx.createRadialGradient(dx, dy, 0, dx, dy, rad * 1.15);
    bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    bGrad.addColorStop(0.7, 'rgba(210, 210, 210, 0.5)');
    bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bCtx.beginPath();
    bCtx.arc(dx, dy, rad * 1.15, 0, Math.PI * 2);
    bCtx.fillStyle = bGrad;
    bCtx.fill();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

function createLeafTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0.0, '#132a18');
  grad.addColorStop(0.32, '#1f4226');
  grad.addColorStop(0.72, '#2d5a34');
  grad.addColorStop(0.92, '#3d6c40');
  grad.addColorStop(1.0, '#5a424d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.moveTo(size * 0.5, size);
  ctx.lineTo(size * 0.5, size * 0.04);
  ctx.strokeStyle = 'rgba(136, 186, 122, 0.55)';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  bCtx.beginPath();
  bCtx.moveTo(size * 0.5, size);
  bCtx.lineTo(size * 0.5, size * 0.04);
  bCtx.strokeStyle = 'rgba(242, 242, 242, 0.65)';
  bCtx.lineWidth = 5;
  bCtx.stroke();

  for (let i = 1; i <= 10; i++) {
    const yStart = size * (0.93 - i * 0.084);
    const yEnd = yStart - size * 0.14;
    const spread = size * (0.46 * Math.sin((i / 11) * Math.PI));
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(size * 0.5, yStart);
      ctx.quadraticCurveTo(
        size * 0.5 + dir * spread * 0.55,
        yStart - size * 0.04,
        size * 0.5 + dir * spread,
        yEnd
      );
      ctx.strokeStyle = 'rgba(148, 198, 132, 0.34)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(size * 0.5, yStart);
      bCtx.quadraticCurveTo(
        size * 0.5 + dir * spread * 0.55,
        yStart - size * 0.04,
        size * 0.5 + dir * spread,
        yEnd
      );
      bCtx.strokeStyle = 'rgba(225, 225, 225, 0.42)';
      bCtx.lineWidth = 2.4;
      bCtx.stroke();
    }
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 252, 255, 1)');
  g.addColorStop(0.24, 'rgba(255, 192, 236, 0.85)');
  g.addColorStop(0.58, 'rgba(192, 132, 252, 0.3)');
  g.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Adds physically-inspired linear backlit subsurface translucency right before
 * #include <opaque_fragment> so ACES Filmic Tone Mapping preserves silky pink highlights.
 */
function applyBacklitPetalShader(
  mat: THREE.MeshPhysicalMaterial,
  glowColorHex: number,
  strength: number
): void {
  const glowColor = new THREE.Color(glowColorHex);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBacklitColor = { value: glowColor };
    shader.uniforms.uBacklitStrength = { value: strength };

    shader.vertexShader =
      'varying vec2 vPetalUv;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvPetalUv = uv;'
      );

    shader.fragmentShader =
      'uniform vec3 uBacklitColor;\nuniform float uBacklitStrength;\nvarying vec2 vPetalUv;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 petalV = normalize(vViewPosition);
        vec3 petalN = normalize(normal);
        float rimFresnel = pow(1.0 - abs(dot(petalN, petalV)), 2.2);
        float tipThinness = smoothstep(0.18, 0.96, vPetalUv.y);
        float edgeThinness = smoothstep(0.08, 0.5, abs(vPetalUv.x - 0.5)) * 0.55 + 0.45;
        outgoingLight += uBacklitColor * (rimFresnel * 0.95 + tipThinness * 0.25) * tipThinness * edgeThinness * uBacklitStrength;
        #include <opaque_fragment>
        `
      );
  };
  mat.customProgramCacheKey = () => `backlit-petal-v2-${glowColorHex}-${strength.toFixed(2)}`;
}

/**
 * Sculpts a genuine CONCAVE-WRAPPING 3D rose petal with TWO dramatic botanical states:
 *
 * Coordinate convention at pivot (0, y, +r):
 *   - Rose center axis lies in -Z.
 *   - Outward away from rose lies in +Z.
 *   - Therefore:
 *       * Concave cup hugging AROUND the rose center means center spine (uNorm=0) is at +Z
 *         and left/right side edges (uNorm=±1) curve INWARD toward -Z:
 *           zCup = -cup * (uNorm * uNorm)
 *       * Closed bud (morph=0): strong inward dome toward -Z at tip so all petals converge
 *         snugly into a TIGHT POINTED TEARDROP ROSEBUD (Panel 1)!
 *       * Full bloom (morph=1): wider lush petal whose upper lip & side corners curl smoothly
 *         OUTWARD (+Z) into the classic reflexed garden-rose petal (Panels 4–6)!
 */
function createRosePetalGeometry(
  width: number,
  height: number,
  cupDepthClosed: number,
  cupDepthOpen: number,
  recurveOpen: number,
  ruffleAmp: number,
  seed: number
): THREE.BufferGeometry {
  const segU = 18;
  const segV = 22;
  const vertCount = (segU + 1) * (segV + 1);

  const posClosed = new Float32Array(vertCount * 3);
  const posOpen = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  const evalPoint = (
    uNorm: number, // -1 .. 1
    v: number, // 0 .. 1
    isOpen: boolean
  ): [number, number, number] => {
    const absU = Math.abs(uNorm);

    // Narrower sleek teardrop silhouette when tightly closed -> wide lush rose petal when open!
    const claw = 0.14;
    const bellyPower = isOpen ? 0.7 : 0.85;
    const crownTaper = isOpen
      ? 1 - 0.14 * Math.pow(Math.max(0, (v - 0.78) / 0.22), 1.8)
      : 1 - 0.56 * Math.pow(Math.max(0, (v - 0.52) / 0.48), 1.55);
    const belly = Math.pow(Math.sin(Math.pow(v, bellyPower) * Math.PI * 0.96), 0.72);
    const widthProfile = (claw + (1 - claw) * belly) * crownTaper;

    // Characteristic gentle pointed rose tip at center top
    const centerPointBoost =
      (isOpen ? 0.055 : 0.12) * Math.pow(v, 3.8) * Math.exp(-absU * absU * 4.8);

    const widthScale = isOpen ? 1.15 : 0.68;
    const x = uNorm * (width * 0.5) * widthProfile * widthScale;

    const yBase =
      v * height * (isOpen ? 1.05 : 0.86) * (1 + centerPointBoost) * (1 - 0.04 * absU * absU * Math.pow(v, 2));

    // TRUE CONCAVE CUPPING: edges (uNorm = ±1) wrap INWARD (-Z) around the bud heart!
    const cup = (isOpen ? cupDepthOpen : cupDepthClosed) * Math.sin(v * Math.PI * 0.92);
    const zCup = -cup * (uNorm * uNorm);

    // Longitudinal curvature:
    // Closed bud: swells gently outward around v=0.35 (ovoid belly), then curves tightly INWARD (-Z) to a pointed bud crown!
    // Open bloom: gentle concave bowl at base, then lush outward reflex curl (+Z) at upper lip!
    const budBelly = isOpen ? 0 : 0.14 * Math.sin(v * Math.PI) * (1 - v * 0.65);
    const inwardArch = isOpen
      ? -height * 0.04 * Math.sin(v * Math.PI * 0.8)
      : -height * 0.36 * Math.pow(v, 1.55);

    const tipProgress = Math.max(0, (v - 0.45) / 0.55);
    const edgeReflex = Math.pow(absU, 1.5) * 0.36 + 0.64;
    const tipCurl = isOpen
      ? recurveOpen * Math.pow(tipProgress, 1.85) * edgeReflex
      : 0;

    // Organic soft petal lip wave
    const ruffle =
      (isOpen ? ruffleAmp : ruffleAmp * 0.1) *
      Math.pow(v, 2.2) *
      Math.sin(uNorm * Math.PI * 2.3 + seed) *
      (0.35 + 0.65 * absU);

    const z = zCup + budBelly + inwardArch + tipCurl + ruffle;
    const y = yBase - Math.max(0, tipCurl) * 0.22;

    return [x, y, z];
  };

  let idx = 0;
  let uvIdx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const uNorm = u * 2 - 1;

      const [cx, cy, cz] = evalPoint(uNorm, v, false);
      const [ox, oy, oz] = evalPoint(uNorm, v, true);

      posClosed[idx] = cx;
      posClosed[idx + 1] = cy;
      posClosed[idx + 2] = cz;

      posOpen[idx] = ox;
      posOpen[idx + 1] = oy;
      posOpen[idx + 2] = oz;
      idx += 3;

      uvs[uvIdx] = u;
      uvs[uvIdx + 1] = v;
      uvIdx += 2;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posClosed, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const openTemp = new THREE.BufferGeometry();
  openTemp.setAttribute('position', new THREE.BufferAttribute(posOpen, 3));
  openTemp.setIndex(indices);
  openTemp.computeVertexNormals();

  geometry.morphAttributes.position = [new THREE.BufferAttribute(posOpen, 3)];
  geometry.morphAttributes.normal = [openTemp.attributes.normal.clone()];
  openTemp.dispose();

  return geometry;
}

/**
 * Pointed botanical calyx sepal that curves snugly around the ovoid closed rosebud
 * in Step 1 (Panel 1), then curls outward & downward in Step 3.
 */
function createSepalGeometry(): THREE.BufferGeometry {
  const segU = 8;
  const segV = 16;
  const vertCount = (segU + 1) * (segV + 1);
  const pos = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  let i3 = 0;
  let i2 = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const uNorm = u * 2 - 1;
      const halfW = 0.24 * Math.sin(Math.pow(v, 0.58) * Math.PI) * (1 - 0.65 * v);
      const x = uNorm * halfW;
      const y = v * 1.18;
      // Concave hug around the bud belly, tapering inward toward bud tip with dainty whisker flare at very end
      const z =
        -0.06 * (uNorm * uNorm) * (1 - v) +
        0.13 * Math.sin(v * Math.PI * 0.85) -
        0.24 * Math.pow(v, 1.8) +
        0.18 * Math.pow(Math.max(0, (v - 0.74) / 0.26), 2.1);
      pos[i3++] = x;
      pos[i3++] = y;
      pos[i3++] = z;
      uvs[i2++] = u;
      uvs[i2++] = v;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLeafletGeometry(length: number, width: number): THREE.BufferGeometry {
  const segU = 12;
  const segV = 16;
  const vertCount = (segU + 1) * (segV + 1);
  const pos = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  let i3 = 0;
  let i2 = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const uNorm = u * 2 - 1;
      const serration = 1 + 0.045 * Math.sin(v * Math.PI * 14) * Math.sin(v * Math.PI);
      const wProfile = Math.sin(Math.pow(v, 0.7) * Math.PI) * serration;
      const x = uNorm * (width * 0.5) * wProfile;
      const y = v * length;
      const z = -0.065 * (1 - Math.abs(uNorm)) * wProfile - 0.24 * Math.pow(v, 2.05);
      pos[i3++] = x;
      pos[i3++] = y;
      pos[i3++] = z;
      uvs[i2++] = u;
      uvs[i2++] = v;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the storyboard-matched photorealistic 3D rose whose silhouette dramatically
 * transforms from a genuine TIGHTLY CLOSED POINTED ROSEBUD -> GROWING GREEN STEM & LEAVES
 * -> PEELING SEPALS -> LAYER-BY-LAYER UNFOLDING PETALS -> FULL LUSH GARDEN ROSE + HALO RING.
 */
export function buildGardenRose(maxAnisotropy: number): RoseAssembly {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const root = new THREE.Group();
  const bloomHead = new THREE.Group();
  bloomHead.position.set(0, 0.52, 0);
  root.add(bloomHead);

  // --- 1. 5 Backlit Velvet PBR Petal Materials (Deep Royal Purple Core -> Soft Luminous Pink Outer) ---
  const whorlMaterials: THREE.MeshPhysicalMaterial[] = [];
  const sheenColors = [0xd888ff, 0xeb98f5, 0xf8a6dc, 0xffbddf, 0xffd6ec];
  const emissiveColors = [0x1c0433, 0x240638, 0x2d0936, 0x350c34, 0x3a1034];
  const backlitColors = [0xa855f7, 0xd946ef, 0xf472b6, 0xff7ec6, 0xffa6d8];
  const backlitStrengths = [0.22, 0.34, 0.48, 0.64, 0.82];

  for (let w = 0; w < 5; w++) {
    const { colorMap, bumpMap } = createPetalTextures(w, maxAnisotropy);
    textures.push(colorMap, bumpMap);

    const mat = new THREE.MeshPhysicalMaterial({
      map: colorMap,
      bumpMap,
      bumpScale: 0.026,
      roughness: 0.48 + (4 - w) * 0.03,
      metalness: 0.02,
      sheen: 0.94,
      sheenRoughness: 0.44,
      sheenColor: new THREE.Color(sheenColors[w]),
      clearcoat: 0.24,
      clearcoatRoughness: 0.26,
      emissive: new THREE.Color(emissiveColors[w]),
      emissiveIntensity: 0.24,
      side: THREE.DoubleSide,
    });
    applyBacklitPetalShader(mat, backlitColors[w], backlitStrengths[w]);
    materials.push(mat);
    whorlMaterials.push(mat);
  }

  // Glossy 3D crystal micro-dewdrops attached to outer petals
  const dewGeo = new THREE.SphereGeometry(0.017, 8, 8);
  dewGeo.scale(1, 0.85, 0.65);
  geometries.push(dewGeo);
  const dewMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fff5fc'),
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 0.88,
  });
  materials.push(dewMat);

  // --- 2. 44 Articulated Petals Across 5 Golden-Angle Whorls ---
  // Notice the dramatic Closed-Bud -> Full-Bloom expansion:
  //   closedRadius is tightly hugged (0.02 .. 0.19) with NEGATIVE/ZERO closedTilt so the bud
  //   is genuinely shut like Panel 1. Then each whorl expands radially + peels wide open
  //   one petal at a time across Steps 3, 4, and 5!
  const GOLDEN_ANGLE = 2.399963229728653;
  const petals: ArticulatedPetal[] = [];

  const whorlSpecs = [
    // Whorl 0: Deepest Royal Purple Inner Spiral Heart (opens LAST: 7.9s – 10.1s)
    {
      count: 8,
      closedRadiusStart: 0.022,
      closedRadiusStep: 0.005,
      openRadiusStart: 0.036,
      openRadiusStep: 0.013,
      closedY: 0.05,
      openY: 0.1,
      width: 0.48,
      height: 0.78,
      cupClosed: 0.14,
      cupOpen: 0.17,
      recurve: 0.07,
      ruffle: 0.018,
      closedTilt: -0.09,
      openTiltMin: 0.16,
      openTiltMax: 0.36,
      openStart: 7.75,
      openDur: 2.15,
    },
    // Whorl 1: Rich Royal Purple Inner-Mid Spiral (opens 6.8s – 9.1s)
    {
      count: 9,
      closedRadiusStart: 0.062,
      closedRadiusStep: 0.005,
      openRadiusStart: 0.125,
      openRadiusStep: 0.013,
      closedY: 0.035,
      openY: 0.065,
      width: 0.72,
      height: 0.94,
      cupClosed: 0.2,
      cupOpen: 0.21,
      recurve: 0.15,
      ruffle: 0.028,
      closedTilt: -0.07,
      openTiltMin: 0.38,
      openTiltMax: 0.66,
      openStart: 6.75,
      openDur: 2.25,
    },
    // Whorl 2: Amethyst-Magenta Mid Cup (opens 5.6s – 8.0s)
    {
      count: 9,
      closedRadiusStart: 0.105,
      closedRadiusStep: 0.005,
      openRadiusStart: 0.22,
      openRadiusStep: 0.014,
      closedY: 0.02,
      openY: 0.028,
      width: 0.96,
      height: 1.08,
      cupClosed: 0.25,
      cupOpen: 0.23,
      recurve: 0.24,
      ruffle: 0.04,
      closedTilt: -0.05,
      openTiltMin: 0.68,
      openTiltMax: 0.96,
      openStart: 5.55,
      openDur: 2.3,
    },
    // Whorl 3: Luminous Rose-Pink Outer-Mid Petals (opens 4.4s – 6.8s)
    {
      count: 9,
      closedRadiusStart: 0.148,
      closedRadiusStep: 0.005,
      openRadiusStart: 0.325,
      openRadiusStep: 0.014,
      closedY: 0.005,
      openY: -0.01,
      width: 1.18,
      height: 1.22,
      cupClosed: 0.3,
      cupOpen: 0.24,
      recurve: 0.35,
      ruffle: 0.052,
      closedTilt: -0.03,
      openTiltMin: 0.98,
      openTiltMax: 1.26,
      openStart: 4.35,
      openDur: 2.3,
    },
    // Whorl 4: Grand Soft-Pink Sweeping Outer Guard Petals (opens FIRST: 3.1s – 5.6s)
    {
      count: 9,
      closedRadiusStart: 0.192,
      closedRadiusStep: 0.005,
      openRadiusStart: 0.43,
      openRadiusStep: 0.014,
      closedY: -0.01,
      openY: -0.05,
      width: 1.4,
      height: 1.34,
      cupClosed: 0.34,
      cupOpen: 0.24,
      recurve: 0.46,
      ruffle: 0.065,
      closedTilt: -0.01,
      openTiltMin: 1.26,
      openTiltMax: 1.52,
      openStart: 3.05,
      openDur: 2.35,
    },
  ];

  let globalIndex = 0;
  for (let w = 0; w < whorlSpecs.length; w++) {
    const spec = whorlSpecs[w];
    for (let i = 0; i < spec.count; i++) {
      const frac = i / Math.max(1, spec.count - 1);
      const azimuth = globalIndex * GOLDEN_ANGLE + w * 0.55;
      const closedRadius = spec.closedRadiusStart + i * spec.closedRadiusStep;
      const openRadius = spec.openRadiusStart + i * spec.openRadiusStep;
      const closedY = spec.closedY - frac * 0.01;
      const openY = spec.openY - frac * 0.022;

      const pWidth = spec.width * (0.94 + frac * 0.12);
      const pHeight = spec.height * (0.95 + frac * 0.1);

      const geo = createRosePetalGeometry(
        pWidth,
        pHeight,
        spec.cupClosed,
        spec.cupOpen,
        spec.recurve * (0.92 + frac * 0.18),
        spec.ruffle,
        globalIndex * 1.41
      );
      geometries.push(geo);

      const mesh = new THREE.Mesh(geo, whorlMaterials[w]);
      mesh.castShadow = w >= 3;
      mesh.receiveShadow = true;
      mesh.morphTargetInfluences = [0];

      if (w >= 3 && i % 2 === 0) {
        const drop1 = new THREE.Mesh(dewGeo, dewMat);
        drop1.position.set(
          (i % 4 === 0 ? 1 : -1) * pWidth * 0.17,
          pHeight * 0.62,
          0.02
        );
        drop1.scale.setScalar(0.95 + (i % 3) * 0.25);
        mesh.add(drop1);

        const drop2 = new THREE.Mesh(dewGeo, dewMat);
        drop2.position.set(
          (i % 4 === 0 ? -1 : 1) * pWidth * 0.21,
          pHeight * 0.44,
          0.015
        );
        drop2.scale.setScalar(0.7 + (i % 2) * 0.25);
        mesh.add(drop2);
      }

      const azimuthHolder = new THREE.Group();
      azimuthHolder.rotation.y = azimuth;
      bloomHead.add(azimuthHolder);

      const pivot = new THREE.Group();
      pivot.position.set(0, closedY, closedRadius);
      const closedTilt = spec.closedTilt + frac * 0.02;
      const openTilt =
        spec.openTiltMin + frac * (spec.openTiltMax - spec.openTiltMin);
      const baseRoll =
        (globalIndex % 2 === 0 ? 1 : -1) * 0.042 * (0.65 + frac * 0.35);

      pivot.rotation.x = closedTilt;
      pivot.rotation.z = baseRoll;
      pivot.add(mesh);
      azimuthHolder.add(pivot);

      petals.push({
        pivot,
        mesh,
        whorl: w,
        closedRadius,
        openRadius,
        closedY,
        openY,
        closedTilt,
        openTilt,
        // Noticeable individual stagger so petals visibly peel open ONE BY ONE!
        openStart: spec.openStart + (1 - frac) * 0.72,
        openDuration: spec.openDur,
        baseRoll,
        swayPhase: globalIndex * 0.91,
        swayAmp: 0.011 + w * 0.0055,
      });

      globalIndex++;
    }
  }

  // --- 3. Progressive Downward-Growing Green Stem, Receptacle, Calyx Sepals & Emerging Leaves ---
  const { colorMap: leafColorMap, bumpMap: leafBumpMap } = createLeafTextures(maxAnisotropy);
  textures.push(leafColorMap, leafBumpMap);

  const foliageMaterial = new THREE.MeshPhysicalMaterial({
    map: leafColorMap,
    bumpMap: leafBumpMap,
    bumpScale: 0.022,
    roughness: 0.36,
    metalness: 0.03,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    sheen: 0.35,
    sheenColor: new THREE.Color('#86efac'),
    side: THREE.DoubleSide,
  });
  materials.push(foliageMaterial);

  const stemMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#274f2c'),
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.18,
    clearcoatRoughness: 0.38,
  });
  materials.push(stemMaterial);

  // Curved natural stem ordered STRICTLY TOP -> BOTTOM so setDrawRange grows it downward!
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.34, 0),
    new THREE.Vector3(-0.025, -0.25, 0.02),
    new THREE.Vector3(0.035, -0.92, -0.015),
    new THREE.Vector3(-0.02, -1.56, 0.02),
    new THREE.Vector3(0.01, -2.18, 0.0),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 44, 0.064, 12, false);
  const stemTotalIndices = stemGeo.index ? stemGeo.index.count : 0;
  stemGeo.setDrawRange(0, 0);
  geometries.push(stemGeo);

  const stemMesh = new THREE.Mesh(stemGeo, stemMaterial);
  stemMesh.receiveShadow = true;
  root.add(stemMesh);

  const recepPoints = [
    new THREE.Vector2(0.064, -0.32),
    new THREE.Vector2(0.11, -0.22),
    new THREE.Vector2(0.24, -0.11),
    new THREE.Vector2(0.31, -0.02),
    new THREE.Vector2(0.26, 0.05),
    new THREE.Vector2(0.01, 0.06),
  ];
  const recepGeo = new THREE.LatheGeometry(recepPoints, 24);
  geometries.push(recepGeo);
  const receptacleMesh = new THREE.Mesh(recepGeo, stemMaterial);
  receptacleMesh.position.set(0, 0.48, 0);
  root.add(receptacleMesh);

  // 5 Pointed Calyx Sepals hugging the tight rosebud in Step 1, peeling dramatically back in Step 3
  const sepalGeo = createSepalGeometry();
  geometries.push(sepalGeo);
  const sepals: ArticulatedSepal[] = [];

  for (let s = 0; s < 5; s++) {
    const az = (s / 5) * Math.PI * 2 + 0.32;
    const holder = new THREE.Group();
    holder.rotation.y = az;
    holder.position.set(0, 0.44, 0);
    root.add(holder);

    const pivot = new THREE.Group();
    pivot.position.set(0, 0, 0.23);
    const closedTilt = -0.06;
    const openTilt = 2.18 + (s % 2) * 0.14;
    pivot.rotation.x = closedTilt;

    const mesh = new THREE.Mesh(sepalGeo, foliageMaterial);
    pivot.add(mesh);
    holder.add(pivot);

    sepals.push({
      pivot,
      closedTilt,
      openTilt,
      swayPhase: s * 1.25,
    });
  }

  // Symmetrical Glossy Veined Rose Leaves emerging & unfurling as the stem grows downward
  const mainLeafletGeo = createLeafletGeometry(0.98, 0.54);
  const sideLeafletGeo = createLeafletGeometry(0.68, 0.38);
  const petioleGeo = new THREE.CylinderGeometry(0.016, 0.022, 0.44, 8);
  petioleGeo.translate(0, 0.22, 0);
  geometries.push(mainLeafletGeo, sideLeafletGeo, petioleGeo);

  const leaves: ArticulatedLeaf[] = [];
  const leafConfigs = [
    {
      pos: new THREE.Vector3(-0.01, -1.32, 0.01),
      rotX: 0.22,
      rotY: 0.26,
      rotZ: 1.18,
      scale: 1.08,
      emergeStart: 1.95,
      emergeDuration: 1.25,
    },
    {
      pos: new THREE.Vector3(0.02, -1.28, 0.01),
      rotX: 0.2,
      rotY: -0.26,
      rotZ: -1.16,
      scale: 1.05,
      emergeStart: 2.1,
      emergeDuration: 1.25,
    },
    {
      pos: new THREE.Vector3(0.02, -0.75, -0.02),
      rotX: -0.18,
      rotY: 2.65,
      rotZ: 0.96,
      scale: 0.86,
      emergeStart: 1.65,
      emergeDuration: 1.15,
    },
  ];

  leafConfigs.forEach((cfg, idx) => {
    const pivot = new THREE.Group();
    pivot.position.copy(cfg.pos);
    pivot.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
    pivot.scale.setScalar(0.001);

    const petiole = new THREE.Mesh(petioleGeo, stemMaterial);
    pivot.add(petiole);

    const term = new THREE.Mesh(mainLeafletGeo, foliageMaterial);
    term.position.set(0, 0.4, 0);
    term.rotation.x = 0.22;
    pivot.add(term);

    const leftLeaf = new THREE.Mesh(sideLeafletGeo, foliageMaterial);
    leftLeaf.position.set(-0.03, 0.22, 0);
    leftLeaf.rotation.set(0.14, 0.16, 0.88);
    pivot.add(leftLeaf);

    const rightLeaf = new THREE.Mesh(sideLeafletGeo, foliageMaterial);
    rightLeaf.position.set(0.03, 0.22, 0);
    rightLeaf.rotation.set(0.14, -0.16, -0.88);
    pivot.add(rightLeaf);

    root.add(pivot);
    leaves.push({
      pivot,
      baseRotX: cfg.rotX,
      baseRotY: cfg.rotY,
      baseRotZ: cfg.rotZ,
      targetScale: cfg.scale,
      emergeStart: cfg.emergeStart,
      emergeDuration: cfg.emergeDuration,
      swayPhase: idx * 2.15,
    });
  });

  // --- 4. Subtle Shimmering Violet Base Light Ripples Beneath Stem ---
  const rippleUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  const rippleGeo = new THREE.PlaneGeometry(4.2, 4.2);
  rippleGeo.rotateX(-Math.PI / 2);
  geometries.push(rippleGeo);

  const rippleMat = new THREE.ShaderMaterial({
    uniforms: rippleUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float ring1 = smoothstep(0.055, 0.0, abs(fract(dist * 3.2 - uTime * 0.24) - 0.5) - 0.02);
        float ring2 = smoothstep(0.04, 0.0, abs(dist - 0.32));
        float ring3 = smoothstep(0.035, 0.0, abs(dist - 0.58));
        float coreGlow = exp(-dist * 3.8) * 0.65;
        float radialFade = smoothstep(0.95, 0.15, dist);
        float alpha = (ring1 * 0.34 + ring2 * 0.28 + ring3 * 0.18 + coreGlow) * radialFade * uOpacity;
        vec3 col = mix(vec3(0.96, 0.56, 0.84), vec3(0.72, 0.42, 0.98), clamp(dist * 1.2, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha * 0.62);
      }
    `,
  });
  materials.push(rippleMat);

  const ripplePlane = new THREE.Mesh(rippleGeo, rippleMat);
  ripplePlane.position.set(0, -2.08, 0);
  root.add(ripplePlane);

  // --- 5. Panel 6 Orbiting Pink-Purple Glowing Light Ring & Starlight Trail ---
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.72, 0);
  haloGroup.rotation.set(0.28, 0.12, -0.09);
  root.add(haloGroup);

  const haloUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  const haloOuterUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  const createEnergyRingShader = (
    uniforms: { uTime: { value: number }; uOpacity: { value: number } },
    speed: number,
    phaseOffset: number
  ) =>
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float angle = vUv.x * 6.2831853;
          float t = uTime * ${speed.toFixed(2)} + ${phaseOffset.toFixed(2)};
          float comet1 = pow(0.5 + 0.5 * sin(angle - t), 5.0);
          float comet2 = pow(0.5 + 0.5 * sin(angle - t + 3.14159), 4.0);
          float tubeProfile = sin(vUv.y * 3.14159);
          float ribbon = (0.28 + comet1 * 0.95 + comet2 * 0.55) * pow(tubeProfile, 1.4);
          vec3 pink = vec3(1.0, 0.62, 0.86);
          vec3 violet = vec3(0.78, 0.48, 1.0);
          vec3 whiteHot = vec3(1.0, 0.95, 1.0);
          vec3 col = mix(violet, pink, 0.5 + 0.5 * sin(angle + t * 0.6));
          col = mix(col, whiteHot, comet1 * 0.65);
          gl_FragColor = vec4(col, ribbon * uOpacity);
        }
      `,
    });

  const haloRingGeo = new THREE.TorusGeometry(2.18, 0.024, 10, 96);
  haloRingGeo.rotateX(Math.PI / 2);
  haloRingGeo.scale(1.08, 1.0, 0.78);
  geometries.push(haloRingGeo);

  const haloMat = createEnergyRingShader(haloUniforms, 0.85, 0.0);
  materials.push(haloMat);
  haloGroup.add(new THREE.Mesh(haloRingGeo, haloMat));

  const haloOuterGeo = new THREE.TorusGeometry(2.32, 0.015, 8, 96);
  haloOuterGeo.rotateX(Math.PI / 2);
  haloOuterGeo.scale(1.12, 1.0, 0.74);
  geometries.push(haloOuterGeo);

  const haloOuterMat = createEnergyRingShader(haloOuterUniforms, -0.55, 1.8);
  materials.push(haloOuterMat);
  const haloOuterMesh = new THREE.Mesh(haloOuterGeo, haloOuterMat);
  haloOuterMesh.rotation.z = 0.08;
  haloGroup.add(haloOuterMesh);

  const spriteTex = createGlowSpriteTexture();
  textures.push(spriteTex);

  const haloSparkleCount = 24;
  const hPos = new Float32Array(haloSparkleCount * 3);
  const hCol = new Float32Array(haloSparkleCount * 3);
  const haloPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#ffd0ec'),
    new THREE.Color('#f472b6'),
    new THREE.Color('#d8b4fe'),
  ];
  for (let i = 0; i < haloSparkleCount; i++) {
    const a = (i / haloSparkleCount) * Math.PI * 2;
    const r = 2.16 + ((i % 3) - 1) * 0.14;
    hPos[i * 3] = Math.cos(a) * r * 1.08;
    hPos[i * 3 + 1] = ((i % 5) - 2) * 0.045;
    hPos[i * 3 + 2] = Math.sin(a) * r * 0.78;
    const c = haloPalette[i % haloPalette.length];
    hCol[i * 3] = c.r;
    hCol[i * 3 + 1] = c.g;
    hCol[i * 3 + 2] = c.b;
  }
  const haloSparkleGeo = new THREE.BufferGeometry();
  haloSparkleGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
  haloSparkleGeo.setAttribute('color', new THREE.BufferAttribute(hCol, 3));
  geometries.push(haloSparkleGeo);

  const haloSparkleMat = new THREE.PointsMaterial({
    size: 0.22,
    map: spriteTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  materials.push(haloSparkleMat);
  const haloSparkles = new THREE.Points(haloSparkleGeo, haloSparkleMat);
  haloGroup.add(haloSparkles);

  // --- 6. Delicate 3D Floating Pink & Purple Rose Petals ---
  const floatPetalGeo = createRosePetalGeometry(0.28, 0.34, 0.05, 0.09, 0.06, 0.02, 9.1);
  geometries.push(floatPetalGeo);
  const floatingPetals: FloatingPetal3D[] = [];

  for (let i = 0; i < 10; i++) {
    const mat = whorlMaterials[2 + (i % 3)];
    const mesh = new THREE.Mesh(floatPetalGeo, mat);
    mesh.morphTargetInfluences = [1];
    mesh.scale.setScalar(0.001);
    root.add(mesh);

    floatingPetals.push({
      mesh,
      radius: 2.0 + (i % 5) * 0.3,
      angle: (i / 10) * Math.PI * 2,
      angularSpeed: (i % 2 === 0 ? 1 : -1) * (0.08 + (i % 3) * 0.03),
      yBase: -0.6 + (i % 5) * 0.56,
      yAmp: 0.22 + (i % 3) * 0.09,
      ySpeed: 0.42 + (i % 4) * 0.1,
      rotSpeedX: 0.22 + (i % 3) * 0.1,
      rotSpeedY: 0.28 + (i % 4) * 0.09,
      rotSpeedZ: 0.16 + (i % 2) * 0.11,
      phase: i * 1.21,
      baseScale: 0.65 + (i % 4) * 0.17,
    });
  }

  // --- 7. Soft Ambient Sparkling Dust Motes ---
  const particleRand = seededRandom(8821);
  const particleCount = 46;
  const particlePos = new Float32Array(particleCount * 3);
  const particleBasePositions = new Float32Array(particleCount * 3);
  const particleColors = new Float32Array(particleCount * 3);

  const sparklePalette = [
    new THREE.Color('#fff5fc'),
    new THREE.Color('#fbcfe8'),
    new THREE.Color('#f472b6'),
    new THREE.Color('#d8b4fe'),
    new THREE.Color('#c084fc'),
  ];

  for (let i = 0; i < particleCount; i++) {
    const r = 1.25 + particleRand() * 2.25;
    const theta = particleRand() * Math.PI * 2;
    const y = -1.6 + particleRand() * 3.6;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    particlePos[i * 3] = x;
    particlePos[i * 3 + 1] = y;
    particlePos[i * 3 + 2] = z;

    particleBasePositions[i * 3] = x;
    particleBasePositions[i * 3 + 1] = y;
    particleBasePositions[i * 3 + 2] = z;

    const c = sparklePalette[i % sparklePalette.length];
    particleColors[i * 3] = c.r;
    particleColors[i * 3 + 1] = c.g;
    particleColors[i * 3 + 2] = c.b;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
  geometries.push(particleGeo);

  const particleMat = new THREE.PointsMaterial({
    size: 0.16,
    map: spriteTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  materials.push(particleMat);

  const glowParticles = new THREE.Points(particleGeo, particleMat);
  root.add(glowParticles);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    root,
    bloomHead,
    stemGeo,
    stemTotalIndices,
    receptacleMesh,
    petals,
    sepals,
    leaves,
    floatingPetals,
    glowParticles,
    particleBasePositions,
    rippleUniforms,
    haloGroup,
    haloUniforms,
    haloOuterUniforms,
    haloSparkles,
    dispose,
  };
}
