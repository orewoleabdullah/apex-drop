import type * as THREE from 'three';
import { createSculptedCarMesh, syncSculptedCarMesh, type CarMeshRig } from './carModels';
import type { CarLivery, CarModelId, CarPaintOption, CarState } from './types';

export type { CarMeshRig };

export function createCarMesh(
  livery: CarLivery,
  shadowDiscMap: THREE.Texture,
  isGhost = false,
  isBoss = false,
  opts?: {
    carModelId?: CarModelId;
    paint?: CarPaintOption;
    lightsOn?: boolean;
  }
): CarMeshRig {
  return createSculptedCarMesh(livery, shadowDiscMap, {
    carModelId: opts?.carModelId ?? 'apex-gtr',
    paint: opts?.paint,
    isGhost,
    isBoss,
    lightsOn: opts?.lightsOn,
  });
}

export function syncCarMesh(rig: CarMeshRig, car: CarState, time: number): void {
  syncSculptedCarMesh(rig, car, time);
}
