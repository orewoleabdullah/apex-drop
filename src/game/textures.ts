import * as THREE from 'three';
import { TOKENS } from '../theme/tokens';
import type { TrackPalette } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  opts: {
    srgb: boolean;
    repeatX?: number;
    repeatY?: number;
    wrap?: THREE.Wrapping;
    anisotropy?: number;
  }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = opts.wrap ?? THREE.RepeatWrapping;
  tex.wrapT = opts.wrap ?? THREE.RepeatWrapping;
  if (opts.repeatX !== undefined || opts.repeatY !== undefined) {
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  if (opts.anisotropy) {
    tex.anisotropy = opts.anisotropy;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp circular white racing number roundel CanvasTexture for car doors & hood.
 */
export function createNumberRoundelTexture(
  numberText: string,
  ringColor: string = TOKENS.ink
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  // Subtle rim ring
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();

  // Warm ivory enamel roundel face
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = TOKENS.ivory;
  ctx.fill();

  // Crisp bold racing numeral
  ctx.fillStyle = TOKENS.ink;
  ctx.font = '800 58px "Space Grotesk", "Arial Black", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberText, 64, 67);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Striped Riviera grandstand awning fabric texture.
 */
export function createAwningStripeTexture(
  colorA: string = TOKENS.vermilion,
  colorB: string = TOKENS.ivory
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  const stripes = 8;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * w, 0, w, 128);
  }
  // Subtle scallop shadow along bottom edge
  ctx.fillStyle = 'rgba(23,26,33,0.14)';
  ctx.fillRect(0, 114, 256, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createCoinFaceTexture(isApex: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Outer rim edge dark graphite micro-bezel
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, Math.PI * 2);
  ctx.fillStyle = isApex ? TOKENS.vermilionDark : '#9E7300';
  ctx.fill();

  // Primary outer ring band (twin-ring vermilion/gold for Apex coins)
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fillStyle = isApex ? TOKENS.vermilion : '#D99E00';
  ctx.fill();

  // Warm ivory enamel racing ticks on Apex coin bezel for unmistakable hierarchy
  if (isApex) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.strokeStyle = TOKENS.ivory;
    ctx.lineWidth = 5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 102, Math.sin(a) * 102);
      ctx.lineTo(Math.cos(a) * 116, Math.sin(a) * 116);
      ctx.stroke();
    }
    ctx.restore();

    // Inner gold bevel separator
    ctx.beginPath();
    ctx.arc(128, 128, 99, 0, Math.PI * 2);
    ctx.fillStyle = '#FFE46B';
    ctx.fill();
  }

  // Main brushed Buttercup Gold coin face with radial specular gradient
  const faceR = isApex ? 91 : 104;
  const grad = ctx.createRadialGradient(96, 86, 12, 128, 128, faceR);
  grad.addColorStop(0.0, '#FFF1A8');
  grad.addColorStop(0.38, TOKENS.gold);
  grad.addColorStop(0.84, '#E0A300');
  grad.addColorStop(1.0, '#B88300');
  ctx.beginPath();
  ctx.arc(128, 128, faceR, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle concentric milled coin grooves
  ctx.strokeStyle = 'rgba(130, 88, 0, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, faceR - 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 250, 224, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(128, 128, faceR - 12, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp diagonal specular sheen band
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, faceR, 0, Math.PI * 2);
  ctx.clip();
  const sheen = ctx.createLinearGradient(40, 20, 210, 230);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.42, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();

  // Stamped center A-apex chevron emblem
  ctx.save();
  ctx.translate(128, 128);
  const s = isApex ? 0.92 : 1.02;
  ctx.scale(s, s);

  const drawApexMark = (offsetY: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -54 + offsetY);
    ctx.lineTo(44, 42 + offsetY);
    ctx.lineTo(21, 42 + offsetY);
    ctx.lineTo(0, -7 + offsetY);
    ctx.lineTo(-21, 42 + offsetY);
    ctx.lineTo(-44, 42 + offsetY);
    ctx.closePath();
    ctx.fill();

    // Inner speed crossbar
    ctx.beginPath();
    ctx.moveTo(-18, 15 + offsetY);
    ctx.lineTo(18, 15 + offsetY);
    ctx.lineTo(24, 30 + offsetY);
    ctx.lineTo(-24, 30 + offsetY);
    ctx.closePath();
    ctx.fill();
  };

  // Highlight bevel below, deep stamped ink/vermilion recess above
  drawApexMark(3.5, 'rgba(255, 249, 214, 0.72)');
  drawApexMark(0, isApex ? TOKENS.vermilion : '#7A5400');
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCoinRimTexture(isApex: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  if (isApex) {
    // Twin-ring Vermilion Lacquer enamel center with polished gold bevel edges
    ctx.fillStyle = '#FFE46B';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = TOKENS.vermilion;
    ctx.fillRect(0, 12, 256, 40);
    // Subtle milled diagonal coin edge notches
    ctx.fillStyle = 'rgba(250,246,238,0.28)';
    for (let x = 0; x < 256; x += 16) {
      ctx.fillRect(x, 12, 5, 40);
    }
  } else {
    // Milled Buttercup Gold coin rim
    ctx.fillStyle = '#E0A300';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#FFE97D';
    ctx.fillRect(0, 0, 256, 9);
    ctx.fillRect(0, 55, 256, 9);
    ctx.fillStyle = 'rgba(130, 88, 0, 0.35)';
    for (let x = 0; x < 256; x += 12) {
      ctx.fillRect(x, 9, 4, 46);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createCoinShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  // Soft dark contact shadow oval core
  const shadowGrad = ctx.createRadialGradient(64, 64, 6, 64, 64, 46);
  shadowGrad.addColorStop(0.0, 'rgba(23, 26, 33, 0.46)');
  shadowGrad.addColorStop(0.58, 'rgba(23, 26, 33, 0.22)');
  shadowGrad.addColorStop(1.0, 'rgba(23, 26, 33, 0.0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp subtle golden target ring for unambiguous 3D tarmac alignment
  ctx.beginPath();
  ctx.arc(64, 64, 47, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(242, 183, 5, 0.62)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 244, 184, 0.30)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface TrackTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  guardrailMap: THREE.CanvasTexture;
  showroomFloorMap: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  terrainMap: THREE.CanvasTexture;
  curbMap: THREE.CanvasTexture;
  finishMap: THREE.CanvasTexture;
  boostMap: THREE.CanvasTexture;
  chevronMap: THREE.CanvasTexture;
  gantryBannerMap: THREE.CanvasTexture;
  awningMap: THREE.CanvasTexture;
  shadowDiscMap: THREE.CanvasTexture;
  particleMap: THREE.CanvasTexture;
  coinFaceStdMap: THREE.CanvasTexture;
  coinRimStdMap: THREE.CanvasTexture;
  coinFaceApexMap: THREE.CanvasTexture;
  coinRimApexMap: THREE.CanvasTexture;
  coinShadowMap: THREE.CanvasTexture;
  wetMap: THREE.CanvasTexture;
  dustMap: THREE.CanvasTexture;
  waterMap: THREE.CanvasTexture | null;
  dispose: () => void;
}

function seededNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTrackTextures(
  palette: TrackPalette,
  maxAnisotropy: number,
  trackId: string
): TrackTextureSet {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };
  const seedMap: Record<string, number> = {
    sunburst: 11,
    tangerine: 23,
    alpine: 37,
    'jade-terrace': 53,
    'saffron-docks': 71,
  };
  const rand = seededNoise(seedMap[trackId] ?? 37);

  // 1. Tactile micro-stipple tarmac aggregate + dark rubber racing grooves + crisp white shoulders
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = palette.road;
  actx.fillRect(0, 0, 512, 512);

  // Soft rubber groove bands along racing lines
  const laneGrad = actx.createLinearGradient(0, 0, 512, 0);
  laneGrad.addColorStop(0.0, 'rgba(15,18,24,0.22)');
  laneGrad.addColorStop(0.06, 'rgba(255,255,255,0.03)');
  laneGrad.addColorStop(0.24, 'rgba(15,18,24,0.22)');
  laneGrad.addColorStop(0.32, 'rgba(15,18,24,0.16)');
  laneGrad.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  laneGrad.addColorStop(0.68, 'rgba(15,18,24,0.16)');
  laneGrad.addColorStop(0.76, 'rgba(15,18,24,0.22)');
  laneGrad.addColorStop(0.94, 'rgba(255,255,255,0.03)');
  laneGrad.addColorStop(1.0, 'rgba(15,18,24,0.22)');
  actx.fillStyle = laneGrad;
  actx.fillRect(0, 0, 512, 512);

  // Fine mineral micro-stipple aggregate
  for (let i = 0; i < 9500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const sz = rand() < 0.75 ? 1.2 : 2.1;
    const v = rand();
    actx.fillStyle =
      v > 0.62
        ? 'rgba(250,246,238,0.065)'
        : v > 0.25
        ? 'rgba(0,0,0,0.10)'
        : 'rgba(20,24,32,0.16)';
    actx.fillRect(x, y, sz, sz);
  }

  // Subtle dashed tire-track sheen streaks
  actx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 18; i++) {
    const x = (i % 2 === 0 ? 128 : 352) + (rand() - 0.5) * 28;
    const y = rand() * 512;
    actx.fillRect(x, y, 4 + rand() * 5, 42 + rand() * 55);
  }

  // Crisp painted solid shoulder lines in Warm Ivory
  actx.fillStyle = palette.roadLine;
  actx.fillRect(8, 0, 11, 512);
  actx.fillRect(493, 0, 11, 512);

  const asphaltMap = track(finalizeTexture(ac, { srgb: true, anisotropy: maxAnisotropy }));

  const [bc, bctx] = makeCanvas(256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5800; i++) {
    const v = Math.floor(88 + rand() * 82);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(rand() * 256, rand() * 256, 1.5, 1.5);
  }
  const asphaltBump = track(finalizeTexture(bc, { srgb: false, anisotropy: maxAnisotropy }));

  // 1b. PBR asphalt roughness map: worn rubber grooves slightly specular (~0.56), shoulders matte (~0.95)
  const [rc, rctx] = makeCanvas(256, 256);
  const rGrad = rctx.createLinearGradient(0, 0, 256, 0);
  rGrad.addColorStop(0.0, 'rgb(242,242,242)');
  rGrad.addColorStop(0.14, 'rgb(225,225,225)');
  rGrad.addColorStop(0.28, 'rgb(148,148,148)');
  rGrad.addColorStop(0.36, 'rgb(170,170,170)');
  rGrad.addColorStop(0.50, 'rgb(224,224,224)');
  rGrad.addColorStop(0.64, 'rgb(170,170,170)');
  rGrad.addColorStop(0.72, 'rgb(148,148,148)');
  rGrad.addColorStop(0.86, 'rgb(225,225,225)');
  rGrad.addColorStop(1.0, 'rgb(242,242,242)');
  rctx.fillStyle = rGrad;
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = Math.floor(135 + rand() * 98);
    rctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
    rctx.fillRect(rand() * 256, rand() * 256, 1.8, 1.8);
  }
  const asphaltRoughness = track(finalizeTexture(rc, { srgb: false, anisotropy: maxAnisotropy }));

  // 1c. Corrugated steel W-beam guardrail shading map
  const [grc, grctx] = makeCanvas(256, 128);
  const grGrad = grctx.createLinearGradient(0, 0, 0, 128);
  grGrad.addColorStop(0.0, '#D8DCE2');
  grGrad.addColorStop(0.18, '#F6F8FB');
  grGrad.addColorStop(0.34, '#9BA2AD');
  grGrad.addColorStop(0.50, '#E8ECF2');
  grGrad.addColorStop(0.66, '#8F96A2');
  grGrad.addColorStop(0.84, '#F0F3F7');
  grGrad.addColorStop(1.0, '#9DA4B0');
  grctx.fillStyle = grGrad;
  grctx.fillRect(0, 0, 256, 128);
  // Subtle bolted vertical splice seams
  grctx.fillStyle = 'rgba(23,26,33,0.18)';
  for (let x = 0; x < 256; x += 64) {
    grctx.fillRect(x, 0, 3, 128);
    grctx.beginPath();
    grctx.arc(x + 9, 44, 3, 0, Math.PI * 2);
    grctx.arc(x + 9, 84, 3, 0, Math.PI * 2);
    grctx.fill();
  }
  const guardrailMap = track(finalizeTexture(grc, { srgb: true, repeatX: 1, repeatY: 1, anisotropy: maxAnisotropy }));

  // 1d. Ceramic studio turntable floor rings for 3D Car Showroom
  const [sfc, sfctx] = makeCanvas(512, 512);
  const sfBg = sfctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  sfBg.addColorStop(0.0, '#FFFDF8');
  sfBg.addColorStop(0.58, '#F4EFE4');
  sfBg.addColorStop(0.88, '#E7DFCE');
  sfBg.addColorStop(1.0, '#D6CCB8');
  sfctx.fillStyle = sfBg;
  sfctx.fillRect(0, 0, 512, 512);
  // Concentric brushed precision grooves
  sfctx.strokeStyle = 'rgba(23,26,33,0.10)';
  sfctx.lineWidth = 2;
  for (const r of [90, 148, 202, 240]) {
    sfctx.beginPath();
    sfctx.arc(256, 256, r, 0, Math.PI * 2);
    sfctx.stroke();
  }
  // Degree calibration ticks around outer plinth ring
  sfctx.save();
  sfctx.translate(256, 256);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 4 === 0;
    sfctx.strokeStyle = major ? 'rgba(230,57,46,0.65)' : 'rgba(23,26,33,0.18)';
    sfctx.lineWidth = major ? 3 : 1.5;
    sfctx.beginPath();
    sfctx.moveTo(Math.cos(a) * (major ? 222 : 229), Math.sin(a) * (major ? 222 : 229));
    sfctx.lineTo(Math.cos(a) * 239, Math.sin(a) * 239);
    sfctx.stroke();
  }
  sfctx.restore();
  const showroomFloorMap = track(finalizeTexture(sfc, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: maxAnisotropy }));

  // 2. Gravel / sandstone runoff shoulder texture with organic grain
  const [gc, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = palette.gravel;
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    gctx.fillStyle = rand() > 0.48 ? 'rgba(255,250,240,0.20)' : 'rgba(60,40,20,0.12)';
    gctx.fillRect(x, y, 2 + rand() * 2, 1.5 + rand() * 1.5);
  }
  const gravelMap = track(finalizeTexture(gc, { srgb: true, anisotropy: maxAnisotropy }));

  // 3. Stylized terrain biome texture (mowed coastal lawn / sandstone strata / alpine turf)
  const [tc, tctx] = makeCanvas(512, 512);
  tctx.fillStyle = palette.terrain;
  tctx.fillRect(0, 0, 512, 512);
  tctx.fillStyle = palette.terrainAlt;
  if (trackId === 'sunburst') {
    for (let x = 0; x < 512; x += 64) {
      tctx.fillRect(x, 0, 32, 512);
    }
  } else if (trackId === 'tangerine') {
    for (let y = 0; y < 512; y += 34) {
      tctx.globalAlpha = 0.22 + rand() * 0.24;
      tctx.fillRect(0, y, 512, 16 + rand() * 14);
    }
    tctx.globalAlpha = 1;
  } else if (trackId === 'jade-terrace') {
    // Terraced bamboo-highland contours & subtle rice-terrace tonal stripes
    for (let y = 0; y < 512; y += 64) {
      tctx.globalAlpha = 0.22;
      tctx.fillRect(0, y, 512, 30);
    }
    tctx.globalAlpha = 0.14;
    tctx.strokeStyle = '#EDE3D0';
    tctx.lineWidth = 3;
    for (let y = 32; y < 512; y += 64) {
      tctx.beginPath();
      tctx.moveTo(0, y);
      tctx.lineTo(512, y);
      tctx.stroke();
    }
    tctx.globalAlpha = 1;
  } else if (trackId === 'saffron-docks') {
    // Warm sunlit concrete pier expansion slabs + subtle weathered seams
    tctx.globalAlpha = 0.35;
    for (let x = 0; x < 512; x += 128) {
      for (let y = 0; y < 512; y += 128) {
        if (((x / 128) + (y / 128)) % 2 === 0) {
          tctx.fillRect(x, y, 128, 128);
        }
      }
    }
    tctx.globalAlpha = 1;
    tctx.strokeStyle = 'rgba(23,26,33,0.12)';
    tctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 128) {
      tctx.beginPath();
      tctx.moveTo(x, 0);
      tctx.lineTo(x, 512);
      tctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      tctx.beginPath();
      tctx.moveTo(0, y);
      tctx.lineTo(512, y);
      tctx.stroke();
    }
  } else {
    for (let i = 0; i < 28; i++) {
      tctx.globalAlpha = 0.16 + rand() * 0.18;
      tctx.beginPath();
      tctx.arc(rand() * 512, rand() * 512, 34 + rand() * 52, 0, Math.PI * 2);
      tctx.fill();
    }
    tctx.globalAlpha = 1;
  }
  for (let i = 0; i < 5600; i++) {
    tctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,24,20,0.065)';
    tctx.fillRect(rand() * 512, rand() * 512, 2.5, 2.5);
  }
  const terrainMap = track(
    finalizeTexture(tc, { srgb: true, repeatX: 18, repeatY: 18, anisotropy: maxAnisotropy })
  );

  // 4. Crisp painted Italian ceramic apex curb stripes
  const [kc, kctx] = makeCanvas(256, 256);
  kctx.fillStyle = palette.kerbB;
  kctx.fillRect(0, 0, 256, 256);
  kctx.fillStyle = palette.kerbA;
  kctx.fillRect(0, 0, 256, 128);
  kctx.fillStyle = 'rgba(23,26,33,0.12)';
  kctx.fillRect(0, 124, 256, 4);
  kctx.fillRect(0, 252, 256, 4);
  const curbMap = track(finalizeTexture(kc, { srgb: true, anisotropy: maxAnisotropy }));

  // 5. Crisp checkered start/finish line strip
  const [fc, fctx] = makeCanvas(512, 128);
  fctx.fillStyle = TOKENS.ivory;
  fctx.fillRect(0, 0, 512, 128);
  const cols = 16;
  const rows = 4;
  const cw = 512 / cols;
  const ch = 128 / rows;
  fctx.fillStyle = TOKENS.ink;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) fctx.fillRect(c * cw, r * ch, cw, ch);
    }
  }
  fctx.fillStyle = TOKENS.vermilion;
  fctx.fillRect(0, 0, 512, 8);
  fctx.fillRect(0, 120, 512, 8);
  const finishMap = track(
    finalizeTexture(fc, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: maxAnisotropy })
  );

  // 6. Glossy painted directional boost pad chevrons
  const [pc, pctx] = makeCanvas(256, 256);
  pctx.fillStyle = '#14171E';
  pctx.fillRect(0, 0, 256, 256);
  // Crisp enamel gold side rails
  pctx.fillStyle = TOKENS.gold;
  pctx.fillRect(0, 0, 22, 256);
  pctx.fillRect(234, 0, 22, 256);
  pctx.fillStyle = '#1F2430';
  pctx.fillRect(22, 0, 212, 256);
  for (let i = 0; i < 3; i++) {
    const baseY = i * 85 + 78;
    pctx.fillStyle = i === 1 ? '#FFE45E' : TOKENS.tangerine;
    pctx.beginPath();
    pctx.moveTo(34, baseY);
    pctx.lineTo(128, baseY - 48);
    pctx.lineTo(222, baseY);
    pctx.lineTo(222, baseY - 26);
    pctx.lineTo(128, baseY - 74);
    pctx.lineTo(34, baseY - 26);
    pctx.closePath();
    pctx.fill();
  }
  const boostMap = track(finalizeTexture(pc, { srgb: true, anisotropy: maxAnisotropy }));

  // 7. Bold vermilion/ivory hairpin chevron board
  const [cc, cctx] = makeCanvas(256, 160);
  cctx.fillStyle = TOKENS.ivory;
  cctx.fillRect(0, 0, 256, 160);
  cctx.fillStyle = TOKENS.vermilion;
  cctx.beginPath();
  cctx.moveTo(56, 18);
  cctx.lineTo(156, 18);
  cctx.lineTo(218, 80);
  cctx.lineTo(156, 142);
  cctx.lineTo(56, 142);
  cctx.lineTo(118, 80);
  cctx.closePath();
  cctx.fill();
  cctx.strokeStyle = TOKENS.ink;
  cctx.lineWidth = 10;
  cctx.strokeRect(5, 5, 246, 150);
  const chevronMap = track(
    finalizeTexture(cc, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: maxAnisotropy })
  );

  // 8. Studio Grand Prix overhead gantry banner (warm ivory ceramic plaque)
  const [gbc, gbctx] = makeCanvas(1024, 192);
  gbctx.fillStyle = TOKENS.ivory;
  gbctx.fillRect(0, 0, 1024, 192);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      gbctx.fillStyle = (r + c) % 2 === 0 ? TOKENS.ink : TOKENS.ivory;
      gbctx.fillRect(c * 32, r * 32, 32, 32);
      gbctx.fillRect(1024 - 128 + c * 32, r * 32, 32, 32);
    }
  }
  gbctx.fillStyle = TOKENS.vermilion;
  gbctx.fillRect(128, 0, 768, 22);
  gbctx.fillStyle = TOKENS.gold;
  gbctx.fillRect(128, 22, 768, 8);
  gbctx.fillStyle = TOKENS.ink;
  gbctx.fillRect(128, 174, 768, 18);
  gbctx.fillStyle = TOKENS.ink;
  gbctx.font = '800 76px "Space Grotesk", "Arial Black", system-ui, sans-serif';
  gbctx.textAlign = 'center';
  gbctx.textBaseline = 'middle';
  gbctx.fillText('APEX DROP 3D', 512, 104);
  const gantryBannerMap = track(
    finalizeTexture(gbc, { srgb: true, wrap: THREE.ClampToEdgeWrapping, anisotropy: maxAnisotropy })
  );

  // 9. Striped grandstand awning fabric
  const awningMap = track(createAwningStripeTexture(palette.kerbA, TOKENS.ivory));

  // 10. Soft radial contact shadow disc for cars
  const [shc, shctx] = makeCanvas(128, 128);
  const shGrad = shctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  shGrad.addColorStop(0.0, 'rgba(23, 26, 33, 0.56)');
  shGrad.addColorStop(0.6, 'rgba(23, 26, 33, 0.25)');
  shGrad.addColorStop(1.0, 'rgba(23, 26, 33, 0.0)');
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 128, 128);
  const shadowDiscMap = track(finalizeTexture(shc, { srgb: true, wrap: THREE.ClampToEdgeWrapping }));

  // 11. Soft circular particle sprite
  const [ptc, ptctx] = makeCanvas(64, 64);
  const ptGrad = ptctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  ptGrad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  ptGrad.addColorStop(0.55, 'rgba(255,255,255,0.85)');
  ptGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ptctx.fillStyle = ptGrad;
  ptctx.fillRect(0, 0, 64, 64);
  const particleMap = track(finalizeTexture(ptc, { srgb: true, wrap: THREE.ClampToEdgeWrapping }));

  // 12. Porcelain turquoise coastal bay ripples (Sunburst only)
  let waterMap: THREE.CanvasTexture | null = null;
  if (palette.water) {
    const [wc, wctx] = makeCanvas(256, 256);
    wctx.fillStyle = palette.water;
    wctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 48; i++) {
      wctx.strokeStyle = 'rgba(250,246,238,0.28)';
      wctx.lineWidth = 2.5;
      const y = rand() * 256;
      const x = rand() * 256;
      wctx.beginPath();
      wctx.moveTo(x, y);
      wctx.quadraticCurveTo(x + 20, y - 3.5, x + 40, y);
      wctx.stroke();
    }
    waterMap = track(
      finalizeTexture(wc, { srgb: true, repeatX: 16, repeatY: 10, anisotropy: maxAnisotropy })
    );
  }

  // 13. Die-cast racing medallion coins & grounded shadow target ring
  const coinFaceStdMap = track(createCoinFaceTexture(false));
  const coinRimStdMap = track(createCoinRimTexture(false));
  const coinFaceApexMap = track(createCoinFaceTexture(true));
  const coinRimApexMap = track(createCoinRimTexture(true));
  const coinShadowMap = track(createCoinShadowTexture());

  // 14. Slick zone surface decals (wet slate-blue water sheen & dusty desert ochre)
  const makeSlick = (kind: 'wet' | 'dust'): THREE.CanvasTexture => {
    const [sc, sctx] = makeCanvas(256, 256);
    sctx.clearRect(0, 0, 256, 256);
    const rg = sctx.createRadialGradient(128, 128, 28, 128, 128, 122);
    if (kind === 'wet') {
      rg.addColorStop(0.0, 'rgba(62, 134, 186, 0.72)');
      rg.addColorStop(0.55, 'rgba(72, 150, 200, 0.48)');
      rg.addColorStop(0.84, 'rgba(130, 198, 238, 0.24)');
      rg.addColorStop(1.0, 'rgba(130, 198, 238, 0.0)');
    } else {
      rg.addColorStop(0.0, 'rgba(210, 158, 92, 0.68)');
      rg.addColorStop(0.55, 'rgba(196, 140, 74, 0.44)');
      rg.addColorStop(0.84, 'rgba(228, 184, 120, 0.22)');
      rg.addColorStop(1.0, 'rgba(228, 184, 120, 0.0)');
    }
    sctx.fillStyle = rg;
    sctx.fillRect(0, 0, 256, 256);

    if (kind === 'wet') {
      sctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      sctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        sctx.beginPath();
        sctx.ellipse(
          74 + (i * 23) % 108,
          64 + (i * 31) % 128,
          28 + (i % 3) * 10,
          10 + (i % 2) * 5,
          -0.2 + i * 0.08,
          0,
          Math.PI * 2
        );
        sctx.stroke();
      }
    } else {
      for (let i = 0; i < 160; i++) {
        const dx = 32 + rand() * 192;
        const dy = 32 + rand() * 192;
        if (Math.hypot(dx - 128, dy - 128) > 106) continue;
        sctx.fillStyle = i % 2 === 0 ? 'rgba(255, 236, 198, 0.32)' : 'rgba(128, 76, 30, 0.22)';
        sctx.fillRect(dx, dy, 4 + rand() * 5, 2.5 + rand() * 3.5);
      }
    }
    return track(finalizeTexture(sc, { srgb: true, wrap: THREE.ClampToEdgeWrapping }));
  };

  const wetMap = makeSlick('wet');
  const dustMap = makeSlick('dust');

  return {
    asphaltMap,
    asphaltBump,
    asphaltRoughness,
    guardrailMap,
    showroomFloorMap,
    gravelMap,
    terrainMap,
    curbMap,
    finishMap,
    boostMap,
    chevronMap,
    gantryBannerMap,
    awningMap,
    shadowDiscMap,
    particleMap,
    coinFaceStdMap,
    coinRimStdMap,
    coinFaceApexMap,
    coinRimApexMap,
    coinShadowMap,
    wetMap,
    dustMap,
    waterMap,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
