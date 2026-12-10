import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CHUNK_SIZE } from "@/game/engine/GameConfig";
import { Lighting } from "./Lighting";
import { SCENE } from "./Palette";
import { SkyRenderer } from "./SkyRenderer";
import { WaterRenderer } from "./WaterRenderer";
import { WeatherRenderer } from "./WeatherRenderer";
import { SEASONS, type Season } from "@/types/seasons";
import { useSettings } from "@/store/settingsStore";

interface WorldEnvironmentProps {
  renderRadius: () => number;
  shadowsEnabled: () => boolean;
  water: boolean;
  season?: Season;
  /** Fog start / end as fractions of the render reach. */
  fog?: [number, number];
  sunDirection?: THREE.Vector3;
  /** Flat cloud layer painted into the sky dome. */
  skyClouds?: boolean;
  shadowExtent?: number;
  shadowAhead?: number;
  enableWeather?: boolean;
  dayNightSpeed?: number;
}

/** Sky, fog, dynamic day-night cycle, lights, weather, and water. */
export function WorldEnvironment({
  renderRadius,
  shadowsEnabled,
  water,
  season: seasonProp,
  fog: fogRangeProp,
  sunDirection: initialSunDir = SCENE.sunDirection,
  skyClouds = true,
  shadowExtent,
  shadowAhead,
  enableWeather = true,
}: WorldEnvironmentProps) {
  const scene = useThree((s) => s.scene);
  const settingsSeason = useSettings((s) => s.season);
  const season = seasonProp ?? settingsSeason;
  const theme = SEASONS[season];
  const fogRange = fogRangeProp ?? theme.fogRange;

  const currentSunDir = useRef(initialSunDir.clone());
  const fogColor = useMemo(() => new THREE.Color(theme.fogColor), [theme.fogColor]);

  useEffect(() => {
    scene.fog = new THREE.Fog(fogColor, 40, 100);
    return () => {
      scene.fog = null;
    };
  }, [scene, fogColor]);

  useFrame((state) => {
    // Dynamic Day/Night Cycle orbital progression
    const t = state.clock.elapsedTime * 0.05; // ~2 minutes full day cycle
    const sunAngle = t % (Math.PI * 2);
    currentSunDir.current.set(
      Math.cos(sunAngle) * 0.8,
      Math.sin(sunAngle),
      Math.sin(sunAngle * 0.5) * 0.6,
    ).normalize();

    const fog = scene.fog as THREE.Fog | null;
    if (!fog) return;
    const reach = renderRadius() * CHUNK_SIZE;
    
    // Night vs Day sky dimming
    const isDay = currentSunDir.current.y > 0;
    const dayFactor = Math.max(0.12, Math.min(1, currentSunDir.current.y + 0.3));
    fog.color.copy(fogColor).multiplyScalar(dayFactor);
    fog.near = reach * fogRange[0];
    fog.far = reach * fogRange[1];
  });

  return (
    <>
      <SkyRenderer
        sunDirection={currentSunDir.current}
        clouds={skyClouds}
        zenithColor={theme.skyZenith}
        horizonColor={theme.skyHorizon}
        groundColor={theme.skyGround}
        sunColor={theme.sunColor}
      />
      <Lighting
        shadowsEnabled={shadowsEnabled}
        sunDirection={currentSunDir.current}
        sunColor={theme.sunColor}
        sunIntensity={theme.sunIntensity}
        hemiSky={theme.hemiSky}
        hemiGround={theme.hemiGround}
        hemiIntensity={theme.hemiIntensity}
        shadowExtent={shadowExtent}
        shadowAhead={shadowAhead}
      />
      {water && <WaterRenderer />}
      {enableWeather && <WeatherRenderer />}
    </>
  );
}
