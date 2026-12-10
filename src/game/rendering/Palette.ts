import * as THREE from "three";

/**
 * Scene colour palette — natural Minecraft-like daylight: soft sky blues, warm sunlight,
 * earthy ground bounce. Scene-only; UI colours live in styles.css.
 */
export const SCENE = {
  skyZenith: "#5f93e8",
  skyHorizon: "#c4daf2",
  skyGround: "#a9c3dc",
  sunColor: "#ffe9c7",
  sunIntensity: 2.6,
  hemiSky: "#cfe0f7",
  hemiGround: "#6b5f45",
  hemiIntensity: 0.95,
  water: "#3f6fd8",
  sunDirection: new THREE.Vector3(-0.5, 0.62, 0.36).normalize(),
  /** Warm lantern light used by the menu's hanging lanterns. */
  lantern: "#ffb257",
  lanternCore: "#ffd37a",
} as const;
