import * as THREE from "three";
import { ATLAS_PX, buildAtlasPixels } from "@/game/rendering/TextureAtlas";

/** One shared atlas texture + one shared terrain material for every chunk. */
export function createAtlasTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(buildAtlasPixels(), ATLAS_PX, ATLAS_PX, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainMaterial(atlas: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: atlas,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
  });
}
