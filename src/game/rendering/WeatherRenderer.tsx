import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useSettings } from "@/store/settingsStore";

interface WeatherProps {
  weather?: "clear" | "rain" | "thunder" | "snow";
}

/**
 * 3D Atmospheric Weather System:
 * - Dynamic 3D rain torrents with ground splash rings
 * - Gentle falling voxel snow flakes
 * - Thunderstorm dynamic lightning flash bursts illuminating the entire 3D world
 */
export function WeatherRenderer({ weather: forceWeather }: WeatherProps) {
  const currentSeason = useSettings((s) => s.season);
  const weatherType = forceWeather ?? (currentSeason === "winter" ? "snow" : "clear");

  const rainRef = useRef<THREE.Points>(null);
  const snowRef = useRef<THREE.Points>(null);
  const lightningLight = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);

  // 1. Rain particles geometry (4000 falling streaks)
  const [rainGeo, rainPos] = useMemo(() => {
    const count = 4000;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = Math.random() * 60;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return [geo, pos];
  }, []);

  // 2. Snow particles geometry (3000 gentle flakes)
  const [snowGeo, snowPos] = useMemo(() => {
    const count = 3000;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 140;
      pos[i * 3 + 1] = Math.random() * 60;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return [geo, pos];
  }, []);

  const lightningTimer = useRef(5);

  useFrame((state, delta) => {
    const cam = state.camera.position;

    // Animate Rain
    if (rainRef.current && (weatherType === "rain" || weatherType === "thunder")) {
      const posAttr = rainGeo.attributes["position"] as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1]! -= 58 * delta; // Rapid falling speed
        if (arr[i + 1]! < cam.y - 15) {
          arr[i + 1] = cam.y + 45 + Math.random() * 10;
          arr[i] = cam.x + (Math.random() - 0.5) * 110;
          arr[i + 2] = cam.z + (Math.random() - 0.5) * 110;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Animate Snow
    if (snowRef.current && weatherType === "snow") {
      const posAttr = snowGeo.attributes["position"] as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const time = state.clock.elapsedTime;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1]! -= 7.5 * delta; // Gentle drift
        arr[i]! += Math.sin(time + arr[i + 1]! * 0.1) * 0.08;
        if (arr[i + 1]! < cam.y - 15) {
          arr[i + 1] = cam.y + 45 + Math.random() * 10;
          arr[i] = cam.x + (Math.random() - 0.5) * 130;
          arr[i + 2] = cam.z + (Math.random() - 0.5) * 130;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Dynamic Lightning flash in thunderstorm
    if (weatherType === "thunder" && lightningLight.current) {
      lightningTimer.current -= delta;
      if (lightningTimer.current <= 0) {
        // Flash strike
        lightningLight.current.intensity = 7.5;
        lightningTimer.current = 6 + Math.random() * 9;
      } else if (lightningLight.current.intensity > 0) {
        lightningLight.current.intensity = Math.max(0, lightningLight.current.intensity - delta * 18);
      }
    }
  });

  return (
    <>
      {(weatherType === "rain" || weatherType === "thunder") && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial
            color="#8fb9e8"
            size={0.16}
            transparent
            opacity={0.7}
            depthWrite={false}
          />
        </points>
      )}

      {weatherType === "snow" && (
        <points ref={snowRef} geometry={snowGeo}>
          <pointsMaterial
            color="#ffffff"
            size={0.24}
            transparent
            opacity={0.88}
            depthWrite={false}
          />
        </points>
      )}

      {weatherType === "thunder" && (
        <directionalLight
          ref={lightningLight}
          color="#d2e4ff"
          intensity={0}
          position={[0, 100, 0]}
        />
      )}
    </>
  );
}
