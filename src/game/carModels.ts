import * as THREE from 'three';
import { TOKENS } from '../theme/tokens';
import { getCarById, getFinishMaterialTuning, resolveCarPaint } from './cars';
import { createNumberRoundelTexture } from './textures';
import type { CarLivery, CarModelId, CarPaintOption, CarState, PaintFinish } from './types';

export interface CarMeshRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheelMeshes: THREE.Group[];
  rotorMats: THREE.MeshStandardMaterial[];
  brakeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  drlMat: THREE.MeshStandardMaterial;
  flameLeft: THREE.Mesh;
  flameRight: THREE.Mesh;
  flameMat: THREE.MeshBasicMaterial;
  backfireMeshes: THREE.Mesh[];
  backfireMat: THREE.MeshBasicMaterial;
  bodyMat: THREE.MeshPhysicalMaterial;
  secondaryMat: THREE.MeshPhysicalMaterial;
  stripeMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshPhysicalMaterial;
  caliperMat: THREE.MeshPhysicalMaterial;
  activeWingPivot: THREE.Group | null;
  shadowMesh: THREE.Mesh;
  driftGlowLeft: THREE.Mesh;
  driftGlowRight: THREE.Mesh;
  driftGlowMat: THREE.MeshBasicMaterial;
  bossMarker: THREE.Group | null;
  fadeEntries: Array<{
    mat: THREE.Material;
    baseOpacity: number;
    baseTransparent: boolean;
    baseDepthWrite: boolean;
  }>;
  lastFadeAlpha: number;
  lightsOn: boolean;
  carModelId: CarModelId;
  setLightsOn: (on: boolean) => void;
  applyPaint: (paint: CarPaintOption) => void;
  dispose: () => void;
}

function makeExtrudedProfile(
  points: Array<[number, number]>,
  width: number,
  bevelThickness = 0.08,
  bevelSize = 0.06,
  bevelSegments = 3
): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    s.lineTo(points[i][0], points[i][1]);
  }
  s.closePath();

  // Profile coordinates are (sZ, sY). Rotating Y by -PI/2 maps +X -> +Z (nose forward) and depth -> +-X.
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
  });
  geom.translate(0, 0, -width * 0.5);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

interface ChassisBlueprint {
  chassis: Array<[number, number]>;
  chassisWidth: number;
  cabin: Array<[number, number]>;
  cabinWidth: number;
  roof: { y: number; z: number; w: number; l: number };
  frontZ: number;
  rearZ: number;
  wheelBaseFrontZ: number;
  wheelBaseRearZ: number;
  trackHalfFront: number;
  trackHalfRear: number;
  wheelRadius: number;
  spokeCount: number;
  exhaustY: number;
  exhaustZ: number;
  exhaustPositions: number[];
  exhaustRadius: number;
  roundelY: number;
  roundelZ: number;
  roundelX: number;
}

const BLUEPRINTS: Record<CarModelId, ChassisBlueprint> = {
  'apex-gtr': {
    chassis: [
      [-2.14, 0.30], [-2.18, 0.74], [-1.82, 0.97], [0.86, 0.94],
      [2.06, 0.68], [2.22, 0.43], [2.14, 0.28],
    ],
    chassisWidth: 1.98,
    cabin: [[-1.46, 0.90], [-0.88, 1.40], [0.24, 1.40], [0.92, 0.90]],
    cabinWidth: 1.56,
    roof: { y: 1.45, z: -0.30, w: 1.52, l: 1.24 },
    frontZ: 2.22, rearZ: -2.24,
    wheelBaseFrontZ: 1.38, wheelBaseRearZ: -1.36,
    trackHalfFront: 0.98, trackHalfRear: 1.01,
    wheelRadius: 0.39, spokeCount: 5,
    exhaustY: 0.34, exhaustZ: -2.29, exhaustPositions: [-0.46, 0.46], exhaustRadius: 0.09,
    roundelY: 0.63, roundelZ: -0.06, roundelX: 1.11,
  },
  'bavaria-m4c': {
    chassis: [
      [-2.20, 0.30], [-2.26, 0.78], [-1.90, 0.98], [0.95, 0.96],
      [2.16, 0.70], [2.28, 0.44], [2.20, 0.28],
    ],
    chassisWidth: 2.00,
    cabin: [[-1.50, 0.91], [-0.94, 1.38], [0.18, 1.38], [0.86, 0.91]],
    cabinWidth: 1.54,
    roof: { y: 1.43, z: -0.36, w: 1.50, l: 1.18 },
    frontZ: 2.28, rearZ: -2.29,
    wheelBaseFrontZ: 1.42, wheelBaseRearZ: -1.40,
    trackHalfFront: 0.99, trackHalfRear: 1.02,
    wheelRadius: 0.39, spokeCount: 6,
    exhaustY: 0.33, exhaustZ: -2.33, exhaustPositions: [-0.56, -0.38, 0.38, 0.56], exhaustRadius: 0.072,
    roundelY: 0.64, roundelZ: -0.10, roundelX: 1.12,
  },
  'kuro-s15z': {
    chassis: [
      [-2.18, 0.28], [-2.22, 0.70], [-1.86, 0.92], [0.98, 0.90],
      [2.14, 0.64], [2.26, 0.39], [2.16, 0.26],
    ],
    chassisWidth: 2.00,
    cabin: [[-1.44, 0.85], [-0.92, 1.32], [0.14, 1.32], [0.76, 0.85]],
    cabinWidth: 1.52,
    roof: { y: 1.37, z: -0.38, w: 1.48, l: 1.10 },
    frontZ: 2.26, rearZ: -2.25,
    wheelBaseFrontZ: 1.37, wheelBaseRearZ: -1.35,
    trackHalfFront: 0.99, trackHalfRear: 1.02,
    wheelRadius: 0.38, spokeCount: 6,
    exhaustY: 0.32, exhaustZ: -2.32, exhaustPositions: [-0.56, 0.56], exhaustRadius: 0.11,
    roundelY: 0.60, roundelZ: -0.10, roundelX: 1.12,
  },
  'stuttgart-911rs': {
    chassis: [
      [-2.18, 0.28], [-2.22, 0.74], [-1.82, 0.94], [0.96, 0.87],
      [2.08, 0.61], [2.24, 0.39], [2.12, 0.26],
    ],
    chassisWidth: 2.06,
    cabin: [[-1.56, 0.86], [-0.62, 1.31], [0.16, 1.31], [0.84, 0.84]],
    cabinWidth: 1.56,
    roof: { y: 1.35, z: -0.22, w: 1.48, l: 0.86 },
    frontZ: 2.24, rearZ: -2.24,
    wheelBaseFrontZ: 1.32, wheelBaseRearZ: -1.34,
    trackHalfFront: 1.00, trackHalfRear: 1.05,
    wheelRadius: 0.39, spokeCount: 7,
    exhaustY: 0.34, exhaustZ: -2.30, exhaustPositions: [-0.14, 0.14], exhaustRadius: 0.088,
    roundelY: 0.61, roundelZ: -0.04, roundelX: 1.15,
  },
  'vipera-c8r': {
    chassis: [
      [-2.24, 0.28], [-2.30, 0.74], [-1.92, 0.90], [0.88, 0.86],
      [2.16, 0.59], [2.32, 0.37], [2.18, 0.25],
    ],
    chassisWidth: 2.10,
    cabin: [[-0.96, 0.84], [-0.26, 1.25], [0.36, 1.25], [1.08, 0.80]],
    cabinWidth: 1.54,
    roof: { y: 1.29, z: 0.06, w: 1.44, l: 0.72 },
    frontZ: 2.32, rearZ: -2.32,
    wheelBaseFrontZ: 1.40, wheelBaseRearZ: -1.38,
    trackHalfFront: 1.02, trackHalfRear: 1.06,
    wheelRadius: 0.39, spokeCount: 5,
    exhaustY: 0.34, exhaustZ: -2.34, exhaustPositions: [-0.74, -0.58, 0.58, 0.74], exhaustRadius: 0.072,
    roundelY: 0.58, roundelZ: 0.26, roundelX: 1.17,
  },
  'toro-v12': {
    chassis: [
      [-2.28, 0.26], [-2.35, 0.70], [-1.95, 0.86], [0.82, 0.82],
      [2.16, 0.54], [2.36, 0.35], [2.22, 0.24],
    ],
    chassisWidth: 2.18,
    cabin: [[-0.88, 0.78], [-0.14, 1.20], [0.46, 1.20], [1.26, 0.74]],
    cabinWidth: 1.56,
    roof: { y: 1.24, z: 0.16, w: 1.44, l: 0.66 },
    frontZ: 2.36, rearZ: -2.36,
    wheelBaseFrontZ: 1.42, wheelBaseRearZ: -1.42,
    trackHalfFront: 1.04, trackHalfRear: 1.09,
    wheelRadius: 0.39, spokeCount: 5,
    exhaustY: 0.50, exhaustZ: -2.38, exhaustPositions: [-0.16, 0.16], exhaustRadius: 0.095,
    roundelY: 0.56, roundelZ: 0.24, roundelX: 1.21,
  },
  'modena-488': {
    chassis: [
      [-2.24, 0.27], [-2.31, 0.72], [-1.92, 0.88], [0.86, 0.84],
      [2.12, 0.56], [2.31, 0.36], [2.18, 0.24],
    ],
    chassisWidth: 2.14,
    cabin: [[-0.92, 0.80], [-0.18, 1.22], [0.42, 1.22], [1.18, 0.76]],
    cabinWidth: 1.52,
    roof: { y: 1.26, z: 0.12, w: 1.42, l: 0.68 },
    frontZ: 2.31, rearZ: -2.32,
    wheelBaseFrontZ: 1.39, wheelBaseRearZ: -1.39,
    trackHalfFront: 1.03, trackHalfRear: 1.07,
    wheelRadius: 0.39, spokeCount: 5,
    exhaustY: 0.42, exhaustZ: -2.34, exhaustPositions: [-0.42, 0.42], exhaustRadius: 0.095,
    roundelY: 0.56, roundelZ: 0.24, roundelX: 1.19,
  },
  'molsheim-w16': {
    chassis: [
      [-2.26, 0.27], [-2.33, 0.74], [-1.88, 0.92], [0.86, 0.88],
      [2.10, 0.58], [2.30, 0.37], [2.16, 0.25],
    ],
    chassisWidth: 2.20,
    cabin: [[-1.12, 0.82], [-0.30, 1.24], [0.36, 1.24], [1.06, 0.80]],
    cabinWidth: 1.58,
    roof: { y: 1.28, z: 0.04, w: 1.50, l: 0.78 },
    frontZ: 2.30, rearZ: -2.34,
    wheelBaseFrontZ: 1.41, wheelBaseRearZ: -1.41,
    trackHalfFront: 1.05, trackHalfRear: 1.10,
    wheelRadius: 0.40, spokeCount: 8,
    exhaustY: 0.36, exhaustZ: -2.38, exhaustPositions: [-0.34, -0.14, 0.14, 0.34], exhaustRadius: 0.082,
    roundelY: 0.59, roundelZ: 0.26, roundelX: 1.22,
  },
};

function makeWheelWithBrake(
  radius: number,
  width: number,
  spokeCount: number,
  isLeftSide: boolean,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  spokeMat: THREE.Material,
  rotorMat: THREE.Material,
  caliperMat: THREE.Material,
  geoms: THREE.BufferGeometry[]
): { spinGroup: THREE.Group; caliperMesh: THREE.Mesh } {
  const outerContainer = new THREE.Group();
  const spinGroup = new THREE.Group();
  outerContainer.add(spinGroup);

  // Tire tread cylinder
  const tireGeom = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeom.rotateZ(Math.PI / 2);
  geoms.push(tireGeom);
  const tire = new THREE.Mesh(tireGeom, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinGroup.add(tire);

  // Sidewall lip ring for die-cast alloy depth
  const barrelGeom = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width + 0.025, 20);
  barrelGeom.rotateZ(Math.PI / 2);
  geoms.push(barrelGeom);
  const barrel = new THREE.Mesh(barrelGeom, rimMat);
  spinGroup.add(barrel);

  // Recessed dark wheel well core
  const innerGeom = new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, width + 0.032, 18);
  innerGeom.rotateZ(Math.PI / 2);
  geoms.push(innerGeom);
  const inner = new THREE.Mesh(innerGeom, spokeMat);
  spinGroup.add(inner);

  // Ventilated brake rotor (spins with wheel, glows warm orange-red on heavy braking)
  const rotorGeom = new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, 0.06, 20);
  rotorGeom.rotateZ(Math.PI / 2);
  geoms.push(rotorGeom);
  const rotor = new THREE.Mesh(rotorGeom, rotorMat);
  rotor.position.x = isLeftSide ? width * 0.16 : -width * 0.16;
  spinGroup.add(rotor);

  // Multi-spoke forged alloy face
  const spokeLen = radius * 0.66;
  const spokeGeom = new THREE.BoxGeometry(0.055, spokeLen, 0.065);
  geoms.push(spokeGeom);
  const faceX = isLeftSide ? width * 0.48 : -width * 0.48;
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeom, rimMat);
    spoke.position.set(faceX, Math.cos(angle) * spokeLen * 0.5, Math.sin(angle) * spokeLen * 0.5);
    spoke.rotation.x = -angle;
    spinGroup.add(spoke);
  }

  // Center lock hub cap
  const hubGeom = new THREE.CylinderGeometry(radius * 0.17, radius * 0.19, width + 0.075, 14);
  hubGeom.rotateZ(Math.PI / 2);
  geoms.push(hubGeom);
  const hub = new THREE.Mesh(hubGeom, spokeMat);
  spinGroup.add(hub);

  // Static painted brake caliper mounted inside wheel arc (does NOT spin)
  const calGeom = new THREE.BoxGeometry(0.14, radius * 0.36, radius * 0.24);
  geoms.push(calGeom);
  const caliperMesh = new THREE.Mesh(calGeom, caliperMat);
  caliperMesh.position.set(isLeftSide ? width * 0.22 : -width * 0.22, radius * 0.14, -radius * 0.38);
  outerContainer.add(caliperMesh);

  // Expose spinGroup on userData for easy rig wiring while returning outerContainer
  outerContainer.userData.spinGroup = spinGroup;
  return { spinGroup: outerContainer, caliperMesh };
}

function addInteriorCockpit(
  bodyGroup: THREE.Group,
  bp: ChassisBlueprint,
  trackGeom: <T extends THREE.BufferGeometry>(g: T) => T,
  interiorMat: THREE.Material,
  seatAccentMat: THREE.Material
): void {
  const cabinCenterZ = (bp.cabin[0][0] + bp.cabin[3][0]) * 0.5;
  const floorY = bp.cabin[0][1] - 0.04;

  // Tub floor & center console
  const console = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.28, 0.24, 1.05)), interiorMat);
  console.position.set(0, floorY + 0.10, cabinCenterZ + 0.08);
  bodyGroup.add(console);

  // Bucket seats
  const seatBackG = trackGeom(new THREE.BoxGeometry(0.42, 0.36, 0.16));
  for (const sx of [-0.36, 0.36]) {
    const back = new THREE.Mesh(seatBackG, seatAccentMat);
    back.position.set(sx, floorY + 0.19, cabinCenterZ - 0.18);
    back.rotation.x = -0.22;
    bodyGroup.add(back);
  }

  // Dashboard & steering wheel (+X is left-hand drive side)
  const dash = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.26, 0.18, 0.30)), interiorMat);
  dash.position.set(0, floorY + 0.18, cabinCenterZ + 0.42);
  bodyGroup.add(dash);

  const wheel = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.11, 0.025, 6, 12)), interiorMat);
  wheel.position.set(0.36, floorY + 0.24, cabinCenterZ + 0.24);
  wheel.rotation.x = 0.28;
  bodyGroup.add(wheel);
}

function addSideMirrors(
  bodyGroup: THREE.Group,
  bp: ChassisBlueprint,
  trackGeom: <T extends THREE.BufferGeometry>(g: T) => T,
  bodyMat: THREE.Material,
  trimMat: THREE.Material
): void {
  const stalkG = trackGeom(new THREE.BoxGeometry(0.18, 0.05, 0.08));
  const capG = trackGeom(new THREE.BoxGeometry(0.22, 0.11, 0.16));
  const zPos = bp.cabin[2][0] + 0.24;
  const yPos = bp.cabin[0][1] + 0.14;
  const xBase = bp.cabinWidth * 0.5 + 0.04;
  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(stalkG, trimMat);
    stalk.position.set(side * (xBase + 0.05), yPos - 0.03, zPos);
    bodyGroup.add(stalk);
    const cap = new THREE.Mesh(capG, bodyMat);
    cap.position.set(side * (xBase + 0.14), yPos + 0.02, zPos - 0.02);
    bodyGroup.add(cap);
  }
}

export function createSculptedCarMesh(
  livery: CarLivery,
  shadowDiscMap: THREE.Texture,
  opts?: {
    carModelId?: CarModelId;
    paint?: CarPaintOption;
    isGhost?: boolean;
    isBoss?: boolean;
    lightsOn?: boolean;
  }
): CarMeshRig {
  const carModelId: CarModelId = opts?.carModelId ?? 'apex-gtr';
  const spec = getCarById(carModelId);
  const bp = BLUEPRINTS[carModelId];
  const isGhost = Boolean(opts?.isGhost);
  const isBoss = Boolean(opts?.isBoss);
  const paint: CarPaintOption = opts?.paint ?? {
    id: livery.id,
    name: livery.name,
    body: livery.body,
    secondary: spec.factoryPaint.secondary,
    stripe: livery.stripe,
    accent: livery.accent,
    caliper: spec.factoryPaint.caliper,
    finish: spec.factoryPaint.finish,
    number: livery.number,
  };

  const geoms: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const fadeEntries: CarMeshRig['fadeEntries'] = [];

  const trackGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geoms.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T, skipFade = false): T => {
    mats.push(m);
    if (!isGhost && !skipFade) {
      fadeEntries.push({
        mat: m,
        baseOpacity: m.opacity,
        baseTransparent: m.transparent,
        baseDepthWrite: m.depthWrite,
      });
    }
    return m;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const finishTune = getFinishMaterialTuning(paint.finish);
  const ghostOpacity = 0.42;

  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isGhost ? 0x38bdf8 : new THREE.Color(paint.body),
      clearcoat: isGhost ? 0.2 : finishTune.clearcoat,
      clearcoatRoughness: isGhost ? 0.22 : finishTune.clearcoatRoughness,
      roughness: isGhost ? 0.25 : finishTune.roughness,
      metalness: isGhost ? 0.15 : finishTune.metalness,
      envMapIntensity: isGhost ? 0.55 : finishTune.envMapIntensity,
      transparent: isGhost,
      opacity: isGhost ? ghostOpacity : 1.0,
      depthWrite: !isGhost,
    })
  );

  const secondaryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isGhost ? 0x1e293b : new THREE.Color(paint.secondary),
      clearcoat: isGhost ? 0.1 : 0.72,
      clearcoatRoughness: 0.18,
      roughness: 0.34,
      metalness: 0.35,
      envMapIntensity: 0.9,
      transparent: isGhost,
      opacity: isGhost ? 0.5 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const stripeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isGhost ? 0xffffff : new THREE.Color(paint.stripe),
      clearcoat: isGhost ? 0.1 : 0.85,
      clearcoatRoughness: 0.16,
      roughness: 0.28,
      metalness: 0.08,
      envMapIntensity: 0.72,
      transparent: isGhost,
      opacity: isGhost ? 0.6 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const accentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isGhost ? 0xe0f2fe : new THREE.Color(paint.accent),
      clearcoat: isGhost ? 0.1 : 0.88,
      clearcoatRoughness: 0.14,
      roughness: 0.28,
      metalness: 0.18,
      envMapIntensity: 0.85,
      transparent: isGhost,
      opacity: isGhost ? 0.5 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const caliperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isGhost ? 0x38bdf8 : new THREE.Color(paint.caliper),
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      roughness: 0.26,
      metalness: 0.22,
      transparent: isGhost,
      opacity: isGhost ? 0.35 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const carbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a1e26,
      clearcoat: 0.68,
      clearcoatRoughness: 0.24,
      roughness: 0.42,
      metalness: 0.28,
      envMapIntensity: 0.8,
      transparent: isGhost,
      opacity: isGhost ? 0.35 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: TOKENS.hex.ink,
      roughness: 0.62,
      metalness: 0.26,
      transparent: isGhost,
      opacity: isGhost ? 0.35 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.9,
      metalness: 0.05,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isGhost ? 0xbae6fd : 0x111a26,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      roughness: 0.06,
      metalness: 0.45,
      envMapIntensity: 1.65,
      transparent: true,
      opacity: isGhost ? 0.32 : 0.72,
      depthWrite: false,
    })
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.93,
      metalness: 0.04,
      transparent: isGhost,
      opacity: isGhost ? 0.28 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e9ee,
      roughness: 0.2,
      metalness: 0.88,
      envMapIntensity: 1.28,
      transparent: isGhost,
      opacity: isGhost ? 0.35 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const spokeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262c38,
      roughness: 0.35,
      metalness: 0.65,
      transparent: isGhost,
      opacity: isGhost ? 0.28 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      emissive: 0xffeec4,
      emissiveIntensity: isGhost ? 0.4 : opts?.lightsOn === false ? 0.12 : 1.6,
      roughness: 0.12,
      transparent: isGhost,
      opacity: isGhost ? 0.4 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const drlMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe8f4ff,
      emissiveIntensity: isGhost ? 0.3 : opts?.lightsOn === false ? 0.15 : 2.1,
      roughness: 0.1,
      transparent: isGhost,
      opacity: isGhost ? 0.4 : 1.0,
      depthWrite: !isGhost,
    })
  );

  const brakeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xff241c,
      emissiveIntensity: opts?.lightsOn === false ? 0.15 : 0.65,
      roughness: 0.16,
      transparent: isGhost,
      opacity: isGhost ? 0.35 : 1.0,
      depthWrite: !isGhost,
    })
  );

  // 1. Main sculpted chassis
  const chassis = new THREE.Mesh(trackGeom(makeExtrudedProfile(bp.chassis, bp.chassisWidth, 0.10, 0.07, 3)), bodyMat);
  chassis.castShadow = !isGhost;
  chassis.receiveShadow = !isGhost;
  bodyGroup.add(chassis);

  // 2. Interior cockpit behind tinted clearcoat glass
  if (!isGhost) {
    addInteriorCockpit(bodyGroup, bp, trackGeom, interiorMat, accentMat);
  }

  // 3. Sculpted greenhouse glass + body roof cap
  const cabin = new THREE.Mesh(trackGeom(makeExtrudedProfile(bp.cabin, bp.cabinWidth, 0.07, 0.05, 3)), glassMat);
  cabin.castShadow = !isGhost;
  bodyGroup.add(cabin);

  const roof = new THREE.Mesh(
    trackGeom(new THREE.BoxGeometry(bp.roof.w, 0.075, bp.roof.l)),
    carModelId === 'toro-v12' || carModelId === 'molsheim-w16' || carModelId === 'kuro-s15z' ? carbonMat : bodyMat
  );
  roof.position.set(0, bp.roof.y, bp.roof.z);
  roof.castShadow = !isGhost;
  bodyGroup.add(roof);

  addSideMirrors(bodyGroup, bp, trackGeom, carModelId === 'kuro-s15z' ? carbonMat : bodyMat, trimMat);

  // 4. Shared aero underbody: front splitter, side skirts, rear diffuser
  const splitter = new THREE.Mesh(
    trackGeom(new THREE.BoxGeometry(bp.chassisWidth + 0.18, 0.08, 0.42)),
    carbonMat
  );
  splitter.position.set(0, 0.25, bp.frontZ - 0.12);
  bodyGroup.add(splitter);

  const skirtGeom = trackGeom(new THREE.BoxGeometry(0.14, 0.12, bp.wheelBaseFrontZ - bp.wheelBaseRearZ - 0.65));
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeom, carbonMat);
    skirt.position.set(side * (bp.chassisWidth * 0.5 + 0.06), 0.26, 0);
    bodyGroup.add(skirt);
  }

  const diffuser = new THREE.Mesh(
    trackGeom(new THREE.BoxGeometry(bp.chassisWidth + 0.06, 0.20, 0.30)),
    carbonMat
  );
  diffuser.position.set(0, 0.28, bp.rearZ + 0.08);
  bodyGroup.add(diffuser);

  // Vertical diffuser strakes on exotic/hyper/track models
  if (spec.carClass === 'TRACK' || spec.carClass === 'EXOTIC' || spec.carClass === 'HYPER') {
    const strakeG = trackGeom(new THREE.BoxGeometry(0.05, 0.24, 0.32));
    for (const sx of [-0.66, -0.34, 0, 0.34, 0.66]) {
      const strake = new THREE.Mesh(strakeG, trimMat);
      strake.position.set(sx, 0.26, bp.rearZ + 0.02);
      bodyGroup.add(strake);
    }
  }

  // 5. Model-specific sculptural details, grilles, wings, and DRL signatures
  let activeWingPivot: THREE.Group | null = null;

  if (carModelId === 'apex-gtr') {
    // Classic twin stripes + rally rear wing
    const sG = trackGeom(new THREE.BoxGeometry(0.20, 0.032, 1.24));
    [-0.21, 0.21].forEach((sx, i) => {
      const hs = new THREE.Mesh(sG, livery.id === 'ceramic-ivory' && i === 1 ? accentMat : stripeMat);
      hs.position.set(sx, 0.90, 1.44);
      hs.rotation.x = 0.20;
      bodyGroup.add(hs);
      const rs = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.20, 0.032, 1.20)), livery.id === 'ceramic-ivory' && i === 1 ? accentMat : stripeMat);
      rs.position.set(sx, 1.50, -0.30);
      bodyGroup.add(rs);
    });
    const grille = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.16, 0.22, 0.08)), trimMat);
    grille.position.set(0, 0.46, bp.frontZ + 0.03);
    bodyGroup.add(grille);
    for (const sx of [-0.66, 0.66]) {
      const sup = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.11, 0.44, 0.26)), trimMat);
      sup.position.set(sx, 1.14, -1.94);
      sup.castShadow = !isGhost;
      bodyGroup.add(sup);
    }
    const wing = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.12, 0.08, 0.44)), accentMat);
    wing.position.set(0, 1.36, -2.02);
    wing.rotation.x = 0.16;
    wing.castShadow = !isGhost;
    bodyGroup.add(wing);
    for (const sx of [-1.06, 1.06]) {
      const ep = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.07, 0.28, 0.52)), trimMat);
      ep.position.set(sx, 1.35, -2.02);
      bodyGroup.add(ep);
    }
    for (const sx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.42, 0.12, 0.09)), headlightMat);
      hl.position.set(sx, 0.64, bp.frontZ + 0.02);
      bodyGroup.add(hl);
    }
    const tl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.82, 0.08, 0.09)), brakeMat);
    tl.position.set(0, 0.76, bp.rearZ - 0.02);
    bodyGroup.add(tl);
  } else if (carModelId === 'bavaria-m4c') {
    // Twin vertical kidney grilles + power-dome hood + ducktail spoiler + angel-eye DRLs
    for (const sx of [-0.21, 0.21]) {
      const frame = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.32, 0.42, 0.10)), carbonMat);
      frame.position.set(sx, 0.50, bp.frontZ + 0.02);
      bodyGroup.add(frame);
      const surround = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.36, 0.46, 0.06)), rimMat);
      surround.position.set(sx, 0.50, bp.frontZ + 0.01);
      bodyGroup.add(surround);
    }
    const powerDome = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.68, 0.09, 1.06)), bodyMat);
    powerDome.position.set(0, 0.96, 1.18);
    powerDome.rotation.x = 0.20;
    bodyGroup.add(powerDome);
    // Subtle ducktail lip
    const ducktail = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.88, 0.14, 0.26)), carbonMat);
    ducktail.position.set(0, 0.96, bp.rearZ + 0.16);
    ducktail.rotation.x = -0.36;
    ducktail.castShadow = !isGhost;
    bodyGroup.add(ducktail);
    // Angel-eye dual DRL rings per headlight
    for (const side of [-1, 1]) {
      for (const offset of [-0.14, 0.14]) {
        const ring = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.085, 0.022, 8, 16)), drlMat);
        ring.position.set(side * 0.72 + offset, 0.64, bp.frontZ + 0.01);
        bodyGroup.add(ring);
      }
      const tailL = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.56, 0.09, 0.09)), brakeMat);
      tailL.position.set(side * 0.68, 0.76, bp.rearZ - 0.02);
      bodyGroup.add(tailL);
    }
  } else if (carModelId === 'kuro-s15z') {
    // Wide intercooler mouth + front canards + tall carbon GT wing + sharp slim DRL blades
    const mouth = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.36, 0.24, 0.08)), trimMat);
    mouth.position.set(0, 0.41, bp.frontZ + 0.03);
    bodyGroup.add(mouth);
    const intercooler = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.96, 0.18, 0.06)), rimMat);
    intercooler.position.set(0, 0.41, bp.frontZ + 0.015);
    bodyGroup.add(intercooler);
    for (const side of [-1, 1]) {
      const canard = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.24, 0.05, 0.34)), carbonMat);
      canard.position.set(side * 1.03, 0.36, bp.frontZ - 0.22);
      canard.rotation.z = side * 0.32;
      bodyGroup.add(canard);
    }
    // Tall drift GT wing
    for (const sx of [-0.62, 0.62]) {
      const pylon = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.08, 0.68, 0.24)), carbonMat);
      pylon.position.set(sx, 1.18, -2.02);
      pylon.rotation.x = 0.2;
      pylon.castShadow = !isGhost;
      bodyGroup.add(pylon);
    }
    const gtWing = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.26, 0.075, 0.46)), carbonMat);
    gtWing.position.set(0, 1.50, -2.14);
    gtWing.rotation.x = 0.2;
    gtWing.castShadow = !isGhost;
    bodyGroup.add(gtWing);
    for (const sx of [-1.13, 1.13]) {
      const ep = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.06, 0.34, 0.56)), accentMat);
      ep.position.set(sx, 1.49, -2.14);
      bodyGroup.add(ep);
    }
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.48, 0.08, 0.08)), drlMat);
      hl.position.set(side * 0.70, 0.58, bp.frontZ + 0.01);
      hl.rotation.y = side * -0.18;
      bodyGroup.add(hl);
      const tl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.56, 0.09, 0.09)), brakeMat);
      tl.position.set(side * 0.66, 0.72, bp.rearZ - 0.01);
      bodyGroup.add(tl);
    }
  } else if (carModelId === 'stuttgart-911rs') {
    // Raised round front fenders + circular LED rings + swan-neck GT wing + rear fender louvers
    for (const side of [-1, 1]) {
      const fender = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.32, 0.38, 1.18, 16)), bodyMat);
      fender.rotation.x = Math.PI / 2;
      fender.scale.set(1.0, 0.65, 1.0);
      fender.position.set(side * 0.80, 0.66, 1.46);
      fender.castShadow = !isGhost;
      bodyGroup.add(fender);

      const ledRing = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.145, 0.025, 10, 20)), drlMat);
      ledRing.position.set(side * 0.80, 0.66, 2.06);
      ledRing.rotation.x = -0.35;
      bodyGroup.add(ledRing);

      const bulb = new THREE.Mesh(trackGeom(new THREE.SphereGeometry(0.10, 12, 10)), headlightMat);
      bulb.position.set(side * 0.80, 0.66, 2.04);
      bodyGroup.add(bulb);
    }
    // Swan-neck top-mounted GT3 wing
    for (const sx of [-0.52, 0.52]) {
      const upright = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.08, 0.68, 0.22)), carbonMat);
      upright.position.set(sx, 1.24, -1.96);
      upright.castShadow = !isGhost;
      bodyGroup.add(upright);
      const hook = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.08, 0.09, 0.34)), carbonMat);
      hook.position.set(sx, 1.56, -2.06);
      bodyGroup.add(hook);
    }
    const wing = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.22, 0.075, 0.48)), bodyMat);
    wing.position.set(0, 1.48, -2.14);
    wing.rotation.x = 0.14;
    wing.castShadow = !isGhost;
    bodyGroup.add(wing);
    for (const sx of [-1.11, 1.11]) {
      const ep = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.06, 0.34, 0.58)), accentMat);
      ep.position.set(sx, 1.46, -2.14);
      bodyGroup.add(ep);
    }
    // Iconic continuous thin rear light bar
    const rearBar = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.94, 0.065, 0.08)), brakeMat);
    rearBar.position.set(0, 0.74, bp.rearZ - 0.02);
    bodyGroup.add(rearBar);
    const engineGrille = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.24, 0.05, 0.54)), carbonMat);
    engineGrille.position.set(0, 0.94, -1.62);
    bodyGroup.add(engineGrille);
  } else if (carModelId === 'vipera-c8r') {
    // Low wedge + boomerang side intakes + glass rear engine bay showing V8 bars
    for (const side of [-1, 1]) {
      const intake = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.24, 0.46, 0.92)), carbonMat);
      intake.position.set(side * 1.04, 0.60, -0.36);
      intake.rotation.y = side * 0.12;
      bodyGroup.add(intake);
      const blade = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.06, 0.48, 0.22)), accentMat);
      blade.position.set(side * 1.15, 0.60, 0.04);
      blade.rotation.z = side * -0.18;
      bodyGroup.add(blade);
    }
    // Glass engine deck + visible crimson V8 intake runners
    const deckFrame = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.36, 0.05, 1.12)), carbonMat);
    deckFrame.position.set(0, 0.91, -1.32);
    bodyGroup.add(deckFrame);
    const v8Block = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.76, 0.16, 0.86)), trimMat);
    v8Block.position.set(0, 0.85, -1.32);
    bodyGroup.add(v8Block);
    for (const sx of [-0.22, 0.22]) {
      const head = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.18, 0.14, 0.78)), new THREE.MeshStandardMaterial({
        color: TOKENS.hex.vermilion, roughness: 0.32, metalness: 0.38,
      }));
      mats.push(head.material as THREE.Material);
      head.position.set(sx, 0.92, -1.32);
      bodyGroup.add(head);
    }
    const deckGlass = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.16, 0.04, 0.98)), glassMat);
    deckGlass.position.set(0, 0.98, -1.32);
    bodyGroup.add(deckGlass);

    // Split twin aero rear wing
    const wing = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.14, 0.08, 0.42)), secondaryMat);
    wing.position.set(0, 1.12, -2.18);
    wing.rotation.x = 0.18;
    wing.castShadow = !isGhost;
    bodyGroup.add(wing);
    for (const sx of [-0.72, 0.72]) {
      const post = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.09, 0.32, 0.22)), carbonMat);
      post.position.set(sx, 0.94, -2.12);
      bodyGroup.add(post);
    }
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.46, 0.08, 0.12)), drlMat);
      hl.position.set(side * 0.76, 0.54, bp.frontZ - 0.04);
      hl.rotation.y = side * -0.24;
      bodyGroup.add(hl);
      const tl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.58, 0.10, 0.09)), brakeMat);
      tl.position.set(side * 0.72, 0.72, bp.rearZ - 0.01);
      bodyGroup.add(tl);
    }
  } else if (carModelId === 'toro-v12') {
    // Stealth wedge + flush Y-shaped front & rear DRL signatures + tucked angular intakes + high center exhaust
    for (const side of [-1, 1]) {
      // Angular Lamborghini-inspired side scoop positioned cleanly behind the door roundel
      const scoop = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.18, 0.34, 0.72)), carbonMat);
      scoop.position.set(side * (bp.chassisWidth * 0.5 + 0.05), 0.56, -0.62);
      bodyGroup.add(scoop);
      const scoopLip = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.06, 0.36, 0.08)), accentMat);
      scoopLip.position.set(side * (bp.chassisWidth * 0.5 + 0.12), 0.56, -0.26);
      bodyGroup.add(scoopLip);

      // Flush front Y-shaped DRL signature resting cleanly along the sloped front fascia
      const yGroup = new THREE.Group();
      yGroup.position.set(side * 0.74, 0.525, bp.frontZ - 0.08);
      yGroup.rotation.x = -Math.PI * 0.36;
      const yStem = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.06, 0.26, 0.055)), drlMat);
      yStem.position.set(0, -0.06, 0.02);
      yGroup.add(yStem);
      const yArmIn = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.05, 0.20, 0.05)), drlMat);
      yArmIn.position.set(-side * 0.08, 0.10, 0.02);
      yArmIn.rotation.z = side * 0.62;
      yGroup.add(yArmIn);
      const yArmOut = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.05, 0.20, 0.05)), drlMat);
      yArmOut.position.set(side * 0.08, 0.10, 0.02);
      yArmOut.rotation.z = -side * 0.62;
      yGroup.add(yArmOut);
      bodyGroup.add(yGroup);

      // Rear Y-shaped LED tail signature
      const ryStem = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.28, 0.055, 0.07)), brakeMat);
      ryStem.position.set(side * 0.72, 0.64, bp.rearZ - 0.01);
      bodyGroup.add(ryStem);
      const ryUp = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.22, 0.05, 0.07)), brakeMat);
      ryUp.position.set(side * 0.88, 0.69, bp.rearZ - 0.01);
      ryUp.rotation.z = side * 0.55;
      bodyGroup.add(ryUp);
      const ryDn = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.22, 0.05, 0.07)), brakeMat);
      ryDn.position.set(side * 0.88, 0.59, bp.rearZ - 0.01);
      ryDn.rotation.z = side * -0.55;
      bodyGroup.add(ryDn);
    }
    // Hex louvered rear engine cover
    for (let i = 0; i < 4; i++) {
      const louver = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.18, 0.045, 0.16)), carbonMat);
      louver.position.set(0, 0.88 - i * 0.02, -0.96 - i * 0.28);
      louver.rotation.x = -0.18;
      bodyGroup.add(louver);
    }
    // Center spine aero fin
    const spine = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.10, 0.24, 1.32)), carbonMat);
    spine.position.set(0, 0.96, -1.52);
    bodyGroup.add(spine);
    // Razor rear lip wing
    const lip = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.16, 0.07, 0.38)), accentMat);
    lip.position.set(0, 0.92, -2.24);
    lip.rotation.x = 0.15;
    bodyGroup.add(lip);
  } else if (carModelId === 'modena-488') {
    // Front aero S-duct + rear flying buttresses + twin circular LED tail rings
    const sDuct = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.68, 0.06, 0.56)), carbonMat);
    sDuct.position.set(0, 0.72, 1.62);
    sDuct.rotation.x = 0.28;
    bodyGroup.add(sDuct);
    const racingStripe = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.32, 0.032, 4.1)), stripeMat);
    racingStripe.position.set(0, 0.94, 0.10);
    bodyGroup.add(racingStripe);
    for (const side of [-1, 1]) {
      // Rear flying buttress strakes
      const buttress = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.18, 0.28, 1.15)), bodyMat);
      buttress.position.set(side * 0.66, 0.98, -1.26);
      buttress.rotation.x = -0.26;
      buttress.castShadow = !isGhost;
      bodyGroup.add(buttress);
      // Sculpted side intake duct
      const intake = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.22, 0.32, 0.72)), carbonMat);
      intake.position.set(side * 1.07, 0.58, -0.44);
      bodyGroup.add(intake);
      // Vertical swept LED headlights
      const hl = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.12, 0.14, 0.44)), drlMat);
      hl.position.set(side * 0.80, 0.60, 1.98);
      hl.rotation.x = 0.30;
      bodyGroup.add(hl);
      // Twin circular LED rear tail rings
      const tailRing = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.14, 0.035, 10, 20)), brakeMat);
      tailRing.position.set(side * 0.72, 0.68, bp.rearZ - 0.02);
      bodyGroup.add(tailRing);
    }
    const duck = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.94, 0.12, 0.24)), bodyMat);
    duck.position.set(0, 0.86, bp.rearZ + 0.14);
    duck.rotation.x = -0.28;
    bodyGroup.add(duck);
  } else if (carModelId === 'molsheim-w16') {
    // Iconic flush horseshoe grille + sweeping C-line two-tone split + quad-eye LEDs + full-width rear blade + ACTIVE rear wing
    const hsGroup = new THREE.Group();
    hsGroup.position.set(0, 0.42, bp.frontZ + 0.01);
    hsGroup.rotation.x = -0.14;
    const hsArch = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.24, 0.048, 10, 22, Math.PI)), rimMat);
    hsArch.position.set(0, 0.02, 0.02);
    hsGroup.add(hsArch);
    const hsMesh = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.215, 0.215, 0.05, 16)), carbonMat);
    hsMesh.rotation.x = Math.PI / 2;
    hsMesh.position.set(0, 0.01, 0);
    hsGroup.add(hsMesh);
    bodyGroup.add(hsGroup);

    // Subtle dark lower rear diffuser clam & two-tone rear haunch accent
    const rearClam = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(bp.chassisWidth + 0.04, 0.48, 1.92)), secondaryMat);
    rearClam.position.set(0, 0.53, -1.26);
    rearClam.castShadow = !isGhost;
    bodyGroup.add(rearClam);
    for (const side of [-1, 1]) {
      // Sweeping C-line chrome trim strictly in the vertical YZ plane framing the side intake
      const cArcHolder = new THREE.Group();
      cArcHolder.position.set(side * (bp.chassisWidth * 0.5 + 0.108), 0.60, -0.32);
      cArcHolder.rotation.y = Math.PI / 2;
      const cArc = new THREE.Mesh(
        trackGeom(new THREE.TorusGeometry(0.32, 0.036, 8, 22, Math.PI)),
        rimMat
      );
      cArc.rotation.z = -Math.PI / 2;
      cArcHolder.add(cArc);
      bodyGroup.add(cArcHolder);

      // Quad-eye front LED strip (4 crisp cubes per side tucked cleanly on fascia)
      for (let q = 0; q < 4; q++) {
        const eye = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.085, 0.055, 0.06)), drlMat);
        eye.position.set(side * (0.58 + q * 0.12), 0.55, bp.frontZ - 0.04);
        bodyGroup.add(eye);
      }
    }
    // Signature center dorsal fin
    const spine = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.08, 0.20, 1.56)), secondaryMat);
    spine.position.set(0, 1.18, -0.78);
    bodyGroup.add(spine);

    // Full-width recessed hypercar rear LED light blade
    const rearRecess = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.08, 0.22, 0.10)), carbonMat);
    rearRecess.position.set(0, 0.68, bp.rearZ - 0.01);
    bodyGroup.add(rearRecess);
    const blade = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.98, 0.055, 0.12)), brakeMat);
    blade.position.set(0, 0.68, bp.rearZ - 0.025);
    bodyGroup.add(blade);

    // Active rear aero wing pivot (tilts up dramatically under heavy braking!)
    activeWingPivot = new THREE.Group();
    activeWingPivot.position.set(0, 0.90, -2.02);
    for (const sx of [-0.62, 0.62]) {
      const arm = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.07, 0.28, 0.14)), rimMat);
      arm.position.set(sx, 0.12, -0.06);
      activeWingPivot.add(arm);
    }
    const activeBlade = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.92, 0.06, 0.44)), secondaryMat);
    activeBlade.position.set(0, 0.26, -0.14);
    activeBlade.castShadow = !isGhost;
    activeWingPivot.add(activeBlade);
    bodyGroup.add(activeWingPivot);
  }

  // 6. Racing number roundels on doors (subtle, clean die-cast feel)
  if (!isGhost) {
    const roundelTex = createNumberRoundelTexture(paint.number || livery.number || '01', TOKENS.ink);
    texs.push(roundelTex);
    const roundelMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: roundelTex,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
        roughness: 0.35,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const sideG = trackGeom(new THREE.PlaneGeometry(0.50, 0.50));
    const leftDoor = new THREE.Mesh(sideG, roundelMat);
    leftDoor.position.set(bp.roundelX, bp.roundelY, bp.roundelZ);
    leftDoor.rotation.y = Math.PI / 2;
    bodyGroup.add(leftDoor);

    const rightDoor = new THREE.Mesh(sideG, roundelMat);
    rightDoor.position.set(-bp.roundelX, bp.roundelY, bp.roundelZ);
    rightDoor.rotation.y = -Math.PI / 2;
    bodyGroup.add(rightDoor);
  }

  // 7. Exhaust pipes (-Z rear)
  const exGeom = trackGeom(new THREE.CylinderGeometry(bp.exhaustRadius, bp.exhaustRadius * 1.12, 0.28, 12));
  exGeom.rotateX(Math.PI / 2);
  for (const sx of bp.exhaustPositions) {
    const ex = new THREE.Mesh(exGeom, rimMat);
    ex.position.set(sx, bp.exhaustY, bp.exhaustZ);
    bodyGroup.add(ex);
  }

  // 8. Boost flame cones + amber deceleration pop flashes
  const flameGeom = trackGeom(new THREE.ConeGeometry(0.18, 1.38, 10));
  flameGeom.rotateX(-Math.PI / 2);
  flameGeom.translate(0, 0, -0.68);
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: TOKENS.hex.gold,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    true
  );
  const flameX = Math.max(0.18, Math.abs(bp.exhaustPositions[0]));
  const flameLeft = new THREE.Mesh(flameGeom, flameMat);
  flameLeft.position.set(flameX, bp.exhaustY, bp.exhaustZ - 0.12);
  flameLeft.visible = false;
  bodyGroup.add(flameLeft);

  const flameRight = new THREE.Mesh(flameGeom, flameMat);
  flameRight.position.set(-flameX, bp.exhaustY, bp.exhaustZ - 0.12);
  flameRight.visible = false;
  bodyGroup.add(flameRight);

  const backfireGeom = trackGeom(new THREE.SphereGeometry(0.17, 8, 6));
  const backfireMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff8a1e,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    true
  );
  const backfireMeshes: THREE.Mesh[] = [];
  for (const sx of [-flameX, flameX]) {
    const bf = new THREE.Mesh(backfireGeom, backfireMat);
    bf.position.set(sx, bp.exhaustY, bp.exhaustZ - 0.16);
    bf.visible = false;
    bodyGroup.add(bf);
    backfireMeshes.push(bf);
  }

  // 9. Rear drift-charge glow orbs
  const glowGeom = trackGeom(new THREE.SphereGeometry(0.24, 8, 6));
  const driftGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: TOKENS.hex.gold,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    true
  );
  const driftGlowLeft = new THREE.Mesh(glowGeom, driftGlowMat);
  driftGlowLeft.position.set(bp.trackHalfRear, 0.24, bp.wheelBaseRearZ - 0.08);
  driftGlowLeft.visible = false;
  root.add(driftGlowLeft);

  const driftGlowRight = new THREE.Mesh(glowGeom, driftGlowMat);
  driftGlowRight.position.set(-bp.trackHalfRear, 0.24, bp.wheelBaseRearZ - 0.08);
  driftGlowRight.visible = false;
  root.add(driftGlowRight);

  // 10. Four multi-spoke alloy wheels with static painted calipers & spinning heat-glow rotors
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Group[] = [];
  const rotorMats: THREE.MeshStandardMaterial[] = [];
  const wheelPositions = [
    { x: bp.trackHalfFront, z: bp.wheelBaseFrontZ, front: true, left: true },
    { x: -bp.trackHalfFront, z: bp.wheelBaseFrontZ, front: true, left: false },
    { x: bp.trackHalfRear, z: bp.wheelBaseRearZ, front: false, left: true },
    { x: -bp.trackHalfRear, z: bp.wheelBaseRearZ, front: false, left: false },
  ];

  for (const wp of wheelPositions) {
    const rotorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8b929e,
        roughness: 0.34,
        metalness: 0.82,
        emissive: 0xff5a1f,
        emissiveIntensity: 0,
        transparent: isGhost,
        opacity: isGhost ? 0.25 : 1.0,
        depthWrite: !isGhost,
      })
    );
    rotorMats.push(rotorMat);
    const { spinGroup: wheelOuter } = makeWheelWithBrake(
      bp.wheelRadius,
      wp.front ? 0.34 : 0.42,
      bp.spokeCount,
      wp.left,
      tireMat,
      rimMat,
      spokeMat,
      rotorMat,
      caliperMat,
      geoms
    );
    const spinGroup = (wheelOuter.userData.spinGroup as THREE.Group) ?? wheelOuter;
    if (wp.front) {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, bp.wheelRadius, wp.z);
      pivot.add(wheelOuter);
      root.add(pivot);
      frontWheelPivots.push(pivot);
    } else {
      wheelOuter.position.set(wp.x, bp.wheelRadius, wp.z);
      root.add(wheelOuter);
    }
    wheelMeshes.push(spinGroup);

    // Sculpted widebody wheel arch fender flare wrapping cleanly over top of each tire
    const archGeom = trackGeom(
      new THREE.TorusGeometry(bp.wheelRadius + 0.065, 0.078, 8, 18, Math.PI)
    );
    const archMat =
      carModelId === 'molsheim-w16' && !wp.front ? secondaryMat : bodyMat;
    const arch = new THREE.Mesh(archGeom, archMat);
    arch.rotation.y = Math.PI / 2;
    arch.scale.set(1.0, 0.92, 2.25);
    arch.position.set(
      wp.left ? bp.chassisWidth * 0.5 + 0.01 : -(bp.chassisWidth * 0.5 + 0.01),
      bp.wheelRadius + 0.01,
      wp.z
    );
    arch.castShadow = !isGhost;
    bodyGroup.add(arch);
  }

  // 11. Grounded AO contact shadow disc (y = 0.032, polygonOffset)
  const shadowGeom = trackGeom(new THREE.PlaneGeometry(bp.chassisWidth + 1.65, Math.abs(bp.frontZ - bp.rearZ) + 1.45));
  shadowGeom.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowDiscMap,
      transparent: true,
      opacity: isGhost ? 0.2 : 0.86,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
  shadowMesh.position.set(0, 0.032, 0);
  root.add(shadowMesh);

  // 12. Tier Boss marker crown
  let bossMarker: THREE.Group | null = null;
  if (isBoss && !isGhost) {
    bossMarker = new THREE.Group();
    bossMarker.position.set(0, 2.72, 0);
    const bossGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: TOKENS.hex.gold,
        emissive: 0xd99b00,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.72,
      }),
      true
    );
    const bossInkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: TOKENS.hex.vermilion,
        emissive: TOKENS.hex.vermilion,
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.28,
      }),
      true
    );
    const coneGeom = trackGeom(new THREE.ConeGeometry(0.42, 0.62, 4));
    coneGeom.rotateX(Math.PI);
    bossMarker.add(new THREE.Mesh(coneGeom, bossGoldMat));
    const crownRing = new THREE.Mesh(trackGeom(new THREE.OctahedronGeometry(0.24, 0)), bossInkMat);
    crownRing.position.y = 0.52;
    bossMarker.add(crownRing);
    root.add(bossMarker);
  }

  let lightsOn = opts?.lightsOn !== false;

  const setLightsOn = (on: boolean) => {
    lightsOn = on;
    if (isGhost) return;
    headlightMat.emissiveIntensity = on ? 1.85 : 0.1;
    drlMat.emissiveIntensity = on ? 2.4 : 0.12;
    brakeMat.emissiveIntensity = on ? 1.05 : 0.16;
  };

  const applyPaint = (nextPaint: CarPaintOption) => {
    if (isGhost) return;
    const tune = getFinishMaterialTuning(nextPaint.finish as PaintFinish);
    bodyMat.color.set(nextPaint.body);
    bodyMat.clearcoat = tune.clearcoat;
    bodyMat.clearcoatRoughness = tune.clearcoatRoughness;
    bodyMat.roughness = tune.roughness;
    bodyMat.metalness = tune.metalness;
    bodyMat.envMapIntensity = tune.envMapIntensity;
    bodyMat.needsUpdate = true;

    secondaryMat.color.set(nextPaint.secondary);
    stripeMat.color.set(nextPaint.stripe);
    accentMat.color.set(nextPaint.accent);
    caliperMat.color.set(nextPaint.caliper);
  };

  return {
    root,
    bodyGroup,
    frontWheelPivots,
    wheelMeshes,
    rotorMats,
    brakeMat,
    headlightMat,
    drlMat,
    flameLeft,
    flameRight,
    flameMat,
    backfireMeshes,
    backfireMat,
    bodyMat,
    secondaryMat,
    stripeMat,
    accentMat,
    caliperMat,
    activeWingPivot,
    shadowMesh,
    driftGlowLeft,
    driftGlowRight,
    driftGlowMat,
    bossMarker,
    fadeEntries,
    lastFadeAlpha: 1,
    lightsOn,
    carModelId,
    setLightsOn,
    applyPaint,
    dispose: () => {
      for (const g of geoms) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}

export function syncSculptedCarMesh(rig: CarMeshRig, car: CarState, time: number): void {
  rig.root.position.set(car.x, 0, car.z);
  rig.root.rotation.y = car.heading;

  rig.bodyGroup.rotation.z = car.bodyRoll;
  rig.bodyGroup.rotation.x = car.bodyPitch;
  rig.bodyGroup.position.y = car.bodyBounce;

  for (const pivot of rig.frontWheelPivots) {
    pivot.rotation.y = car.steerAngle;
  }
  for (const wheel of rig.wheelMeshes) {
    wheel.rotation.x = car.wheelSpin;
  }

  rig.brakeMat.emissiveIntensity = car.braking || car.drifting ? 2.85 : rig.lightsOn ? 0.65 : 0.16;

  // Brake rotor thermal glow (#FF5A1F)
  const heat = Math.max(0, Math.min(1, car.rotorHeat ?? 0));
  for (const rMat of rig.rotorMats) {
    rMat.emissiveIntensity = heat * 2.2;
  }

  // Active aero wing (Molsheim W16 Veyra)
  if (rig.activeWingPivot) {
    rig.activeWingPivot.rotation.x = car.activeWingAngle ?? 0;
  }

  // Boost exhaust flames
  const boosting = car.boostTimer > 0;
  rig.flameLeft.visible = boosting;
  rig.flameRight.visible = boosting;
  if (boosting) {
    const flicker = 0.82 + Math.sin(time * 58) * 0.24;
    const tierScale = car.boostActiveTier === 3 ? 1.58 : car.boostActiveTier === 2 ? 1.24 : 0.88;
    rig.flameLeft.scale.set(tierScale * 0.9, tierScale * 0.9, tierScale * flicker);
    rig.flameRight.scale.set(tierScale * 0.9, tierScale * 0.9, tierScale * flicker);
    if (car.boostActiveTier === 3) rig.flameMat.color.setHex(0xfff4bd);
    else if (car.boostActiveTier === 2) rig.flameMat.color.setHex(0xf26b1d);
    else rig.flameMat.color.setHex(TOKENS.hex.gold);
  }

  // Deceleration / upshift pop flashes
  const pop = (car.backfireTimer ?? 0) > 0;
  for (let i = 0; i < rig.backfireMeshes.length; i++) {
    const m = rig.backfireMeshes[i];
    m.visible = pop && !boosting;
    if (m.visible) {
      const s = 0.7 + Math.abs(Math.sin(time * 90 + i * 2.1)) * 0.9;
      m.scale.setScalar(s);
    }
  }

  // Rear drift-charge glow orbs
  const showDriftGlow = car.drifting && car.driftTier > 0;
  rig.driftGlowLeft.visible = showDriftGlow;
  rig.driftGlowRight.visible = showDriftGlow;
  if (showDriftGlow) {
    const pulse = 0.85 + Math.sin(time * 40) * 0.32;
    const col = car.driftTier === 3 ? 0xfff8d6 : car.driftTier === 2 ? 0xf26b1d : TOKENS.hex.gold;
    rig.driftGlowMat.color.setHex(col);
    const sz = (0.75 + car.driftTier * 0.28) * pulse;
    rig.driftGlowLeft.scale.setScalar(sz);
    rig.driftGlowRight.scale.setScalar(sz);
  }

  if (car.hitFlash > 0.05) {
    rig.bodyMat.emissive.setHex(0xffffff);
    rig.bodyMat.emissiveIntensity = car.hitFlash * 0.28;
  } else {
    rig.bodyMat.emissive.setHex(0x000000);
    rig.bodyMat.emissiveIntensity = 0;
  }

  if (rig.bossMarker) {
    rig.bossMarker.visible = !car.eliminated;
    if (!car.eliminated) {
      rig.bossMarker.position.y = 2.72 + Math.sin(time * 4.5) * 0.22;
      rig.bossMarker.rotation.y = time * 1.9;
    }
  }

  if (rig.fadeEntries.length > 0) {
    const targetAlpha = car.eliminated ? Math.max(0.24, Math.min(1, car.eliminatedAlpha ?? 0.28)) : 1;
    if (Math.abs(targetAlpha - rig.lastFadeAlpha) > 0.01) {
      rig.lastFadeAlpha = targetAlpha;
      const fading = targetAlpha < 0.99;
      for (const entry of rig.fadeEntries) {
        entry.mat.transparent = fading || entry.baseTransparent;
        entry.mat.opacity = entry.baseOpacity * targetAlpha;
        entry.mat.depthWrite = fading ? false : entry.baseDepthWrite;
        entry.mat.needsUpdate = true;
      }
    }
  }
}

export function buildShowroomPaintOption(carModelId: CarModelId, paintId?: string | null): CarPaintOption {
  return resolveCarPaint(carModelId, paintId);
}
