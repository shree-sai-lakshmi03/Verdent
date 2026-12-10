export type Season = "spring" | "summer" | "autumn" | "winter";

export interface SeasonTheme {
  id: Season;
  name: string;
  tagline: string;
  previewImage: string;
  skyZenith: string;
  skyHorizon: string;
  skyGround: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  waterColor: string;
  fogColor: string;
  fogRange: [number, number];
  petalColor: string;
  petalCount: number;
  lanternCore: string;
  lanternGlow: string;
  accentColor: string;
}

export const SEASONS: Record<Season, SeasonTheme> = {
  spring: {
    id: "spring",
    name: "Spring",
    tagline: "Cherry blossom groves, pink petal breezes & tranquil waters",
    previewImage: "/seasons/spring.jpg",
    skyZenith: "#b488d6",
    skyHorizon: "#fcd6e4",
    skyGround: "#8fc097",
    sunColor: "#fff0d0",
    sunIntensity: 2.8,
    hemiSky: "#f5d4e6",
    hemiGround: "#5b7747",
    hemiIntensity: 1.05,
    waterColor: "#6b96e8",
    fogColor: "#f7d2e2",
    fogRange: [0.38, 0.95],
    petalColor: "#fba3c8",
    petalCount: 240,
    lanternCore: "#ffe29a",
    lanternGlow: "#ffb454",
    accentColor: "text-blossom",
  },
  summer: {
    id: "summer",
    name: "Summer",
    tagline: "Sunlit birch & deep oak canopies, forest waterfalls & riverbeds",
    previewImage: "/seasons/summer.jpg",
    skyZenith: "#387beb",
    skyHorizon: "#ffdc96",
    skyGround: "#4d6b38",
    sunColor: "#fff4cf",
    sunIntensity: 3.1,
    hemiSky: "#d4eaff",
    hemiGround: "#40592e",
    hemiIntensity: 1.1,
    waterColor: "#2a62ba",
    fogColor: "#d6e6f5",
    fogRange: [0.42, 0.98],
    petalColor: "#a3dc6a",
    petalCount: 90,
    lanternCore: "#ffda7c",
    lanternGlow: "#ffa73a",
    accentColor: "text-moss",
  },
  autumn: {
    id: "autumn",
    name: "Autumn",
    tagline: "Golden flower plains, amber twilight, bee apiaries & alpine backdrops",
    previewImage: "/seasons/autumn.jpg",
    skyZenith: "#4a71b8",
    skyHorizon: "#fab768",
    skyGround: "#7d5028",
    sunColor: "#ffcf7a",
    sunIntensity: 2.9,
    hemiSky: "#fed29c",
    hemiGround: "#704322",
    hemiIntensity: 0.95,
    waterColor: "#3967a8",
    fogColor: "#fab768",
    fogRange: [0.34, 0.92],
    petalColor: "#e58237",
    petalCount: 200,
    lanternCore: "#ffca6a",
    lanternGlow: "#f58c28",
    accentColor: "text-autumn",
  },
  winter: {
    id: "winter",
    name: "Winter",
    tagline: "Towering snow peaks, mountain waterfall chasms & pine forests",
    previewImage: "/seasons/winter.jpg",
    skyZenith: "#3e5b88",
    skyHorizon: "#dce6f2",
    skyGround: "#a4b5c7",
    sunColor: "#fff8ea",
    sunIntensity: 2.6,
    hemiSky: "#d2e0f0",
    hemiGround: "#58697a",
    hemiIntensity: 0.9,
    waterColor: "#4272a8",
    fogColor: "#d6e2ef",
    fogRange: [0.28, 0.88],
    petalColor: "#ffffff",
    petalCount: 280,
    lanternCore: "#ffe29e",
    lanternGlow: "#ffab43",
    accentColor: "text-sky",
  },
};

