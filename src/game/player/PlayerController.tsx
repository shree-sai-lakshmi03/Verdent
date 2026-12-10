import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { INITIAL_LOAD_RADIUS, MOUSE_BASE, PLAYER_EYE } from "@/game/engine/GameConfig";
import type { ChunkManager } from "@/game/world/ChunkManager";
import { telemetry, useGame } from "@/store/gameStore";
import { useSettings } from "@/store/settingsStore";
import { PlayerInput } from "./PlayerInput";
import { createBody, resolveStuck, stepPlayer, type MoveInput, type PlayerBody } from "./PlayerMovement";
import { isPointerLockSupported, registerLockTarget } from "./pointerLock";

const PITCH_LIMIT = Math.PI / 2 - 0.02;

interface VerdantDebug {
  body: PlayerBody;
  look: { yaw: number; pitch: number };
  start: () => void;
  sim: (seconds: number, input?: Partial<MoveInput>) => PlayerBody;
  stats: () => ReturnType<ChunkManager["stats"]>;
}

declare global {
  interface Window {
    __verdant?: VerdantDebug;
  }
}

/**
 * The game's single stepper: streams chunks, reads input, advances the player,
 * then places the camera. Runs before any other useFrame in the scene.
 */
interface PlayerControllerProps {
  manager: ChunkManager;
  selectedBlock?: number;
  seedId?: string;
}

/**
 * The game's single stepper: streams chunks, reads input, advances the player,
 * supports block placement (right click) and block breaking (left click), then places the camera.
 */
export function PlayerController({ manager, selectedBlock = 1, seedId }: PlayerControllerProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const spawn = useMemo(() => manager.generator.findSpawn(), [manager]);
  const body = useRef<PlayerBody>(createBody(spawn.x, spawn.y + 2, spawn.z));
  const look = useRef({ yaw: 0.8, pitch: -0.15 });
  const input = useMemo(() => new PlayerInput(() => useGame.getState().status === "playing"), []);

  // Raycast block interaction (Left click break block, Right click place block)
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      if (useGame.getState().status !== "playing") return;

      const origin = new THREE.Vector3(body.current.x, body.current.y + PLAYER_EYE, body.current.z);
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(look.current.pitch, look.current.yaw, 0, "YXZ"));

      // DDA voxel raycast
      let t = 0;
      const stepSize = 0.1;
      let lastAir = [Math.floor(origin.x), Math.floor(origin.y), Math.floor(origin.z)];

      while (t < 5.5) {
        t += stepSize;
        const cur = origin.clone().addScaledVector(dir, t);
        const bx = Math.floor(cur.x);
        const by = Math.floor(cur.y);
        const bz = Math.floor(cur.z);

        const bId = manager.getBlock(bx, by, bz);
        if (bId > 0) {
          if (e.button === 0) {
            // Left click: Break block
            manager.setBlock(bx, by, bz, 0);
            if (seedId && typeof window !== "undefined") {
              try {
                const diffKey = `verdant_world_diff_${seedId}`;
                const diff = JSON.parse(localStorage.getItem(diffKey) || '{"edits":{}}');
                diff.edits[`${bx},${by},${bz}`] = 0;
                localStorage.setItem(diffKey, JSON.stringify(diff));
              } catch {
                // ignore
              }
            }
          } else if (e.button === 2) {
            // Right click: Place selected block in adjacent air block
            manager.setBlock(lastAir[0]!, lastAir[1]!, lastAir[2]!, selectedBlock);
            if (seedId && typeof window !== "undefined") {
              try {
                const diffKey = `verdant_world_diff_${seedId}`;
                const diff = JSON.parse(localStorage.getItem(diffKey) || '{"edits":{}}');
                diff.edits[`${lastAir[0]!},${lastAir[1]!},${lastAir[2]!}`] = selectedBlock;
                localStorage.setItem(diffKey, JSON.stringify(diff));
              } catch {
                // ignore
              }
            }
          }
          break;
        } else {
          lastAir = [bx, by, bz];
        }
      }
    };

    window.addEventListener("mousedown", onMouseDown);
    return () => window.removeEventListener("mousedown", onMouseDown);
  }, [gl, manager, selectedBlock, seedId]);

  useEffect(() => {
    body.current = createBody(spawn.x, spawn.y + 2, spawn.z);
  }, [spawn]);

  useEffect(() => {
    const el = gl.domElement;
    camera.rotation.order = "YXZ";
    registerLockTarget(el);
    input.attach(el);

    const onLockChange = () => {
      const g = useGame.getState();
      if (document.pointerLockElement === el) g.setStatus("playing");
      else if (g.status === "playing") {
        input.clear();
        g.setStatus("paused");
      }
    };
    document.addEventListener("pointerlockchange", onLockChange);

    if (import.meta.env.DEV) {
      window.__verdant = {
        body: body.current,
        look: look.current,
        start: () => useGame.getState().setStatus("playing"),
        stats: () => manager.stats(),
        sim: (seconds, partial) => {
          const move: MoveInput = { forward: 0, strafe: 0, up: false, down: false, ...partial };
          const speed = useSettings.getState().flySpeed;
          for (let t = 0; t < seconds; t += 1 / 60) {
            stepPlayer(body.current, move, look.current.yaw, 1 / 60, speed, manager.isSolid);
          }
          return { ...body.current };
        },
      };
    }

    return () => {
      document.removeEventListener("pointerlockchange", onLockChange);
      input.detach();
      registerLockTarget(null);
      if (import.meta.env.DEV) delete window.__verdant;
    };
  }, [gl, camera, input, manager]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const settings = useSettings.getState();
    const game = useGame.getState();
    const b = body.current;
    const l = look.current;

    manager.setCastShadow(settings.shadows);
    manager.update(b.x, b.z, settings.renderDistance);

    if (game.status === "loading") {
      const p = manager.readyFraction(b.x, b.z, INITIAL_LOAD_RADIUS);
      if (Math.abs(p - game.loadProgress) > 0.02) game.setLoadProgress(p);
      if (p >= 1) {
        resolveStuck(b, manager.isSolid);
        game.setLoadProgress(1);
        game.setStatus(isPointerLockSupported() ? "ready" : "playing");
      }
    } else if (game.status === "playing") {
      const [dx, dy] = input.consumeLook();
      const s = settings.mouseSensitivity * MOUSE_BASE;
      l.yaw -= dx * s;
      l.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, l.pitch - dy * s));
      if (input.consumeFlyToggle()) {
        b.flying = !b.flying;
        b.vy = 0;
        game.setFlying(b.flying);
      }
      stepPlayer(b, input.readMove(), l.yaw, dt, settings.flySpeed, manager.isSolid);
    } else {
      input.consumeLook();
      input.consumeFlyToggle();
    }

    camera.position.set(b.x, b.y + PLAYER_EYE, b.z);
    camera.rotation.set(l.pitch, l.yaw, 0);
    if (camera.fov !== settings.fov) {
      camera.fov = settings.fov;
      camera.updateProjectionMatrix();
    }

    telemetry.x = b.x;
    telemetry.y = b.y;
    telemetry.z = b.z;
  });

  return null;
}
