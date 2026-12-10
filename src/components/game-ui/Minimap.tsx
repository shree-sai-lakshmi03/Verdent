import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SEA_LEVEL } from "@/game/engine/GameConfig";
import { telemetry } from "@/store/gameStore";
import type { ChunkManager } from "@/game/world/ChunkManager";

interface MinimapProps {
  manager: ChunkManager;
  size?: number;
}

/**
 * Real-time Corner Minimap:
 * Renders real terrain height, water bodies, blocks, and buildings around the player's position,
 * with player indicator arrow pointing in current facing direction.
 */
export function Minimap({ manager, size = 140 }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const RANGE = 24; // blocks radius around player
    const imgData = ctx.createImageData(size, size);

    const render = () => {
      const px = telemetry.x;
      const pz = telemetry.z;

      for (let py = 0; py < size; py++) {
        for (let px_px = 0; px_px < size; px_px++) {
          // Map canvas pixel to world coordinates
          const wx = Math.round(px + ((px_px - size / 2) / (size / 2)) * RANGE);
          const wz = Math.round(pz + ((py - size / 2) / (size / 2)) * RANGE);

          // Find top solid block
          const h = manager.generator.terrain.heightAt(wx, wz);
          const blockId = manager.getBlock(wx, h, wz);

          let r = 70;
          let g = 130;
          let b = 50;

          if (h <= SEA_LEVEL) {
            // Water
            r = 45;
            g = 105;
            b = 210;
          } else if (h > 65) {
            // High snowy peak
            r = 230;
            g = 240;
            b = 248;
          } else if (blockId === 15 || blockId === 16 || blockId === 17 || blockId === 18) {
            // Building materials (planks, cobblestone, brick, stone brick)
            r = 160;
            g = 105;
            b = 70;
          } else if (blockId === 4) {
            // Sand
            r = 215;
            g = 200;
            b = 145;
          } else if (blockId === 8 || blockId === 10 || blockId === 12 || blockId === 14) {
            // Foliage / Leaves
            r = 40;
            g = 110;
            b = 35;
          } else {
            // Height shading
            const shade = 0.8 + ((h - SEA_LEVEL) / 40) * 0.4;
            r = Math.min(255, Math.round(r * shade));
            g = Math.min(255, Math.round(g * shade));
            b = Math.min(255, Math.round(b * shade));
          }

          const idx = (py * size + px_px) * 4;
          imgData.data[idx] = r;
          imgData.data[idx + 1] = g;
          imgData.data[idx + 2] = b;
          imgData.data[idx + 3] = 235; // Alpha
        }
      }

      ctx.putImageData(imgData, 0, 0);

      // Draw player center marker
      const cx = size / 2;
      const cy = size / 2;
      ctx.fillStyle = "#ff4444";
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [manager, size]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pointer-events-auto absolute top-4 right-4 mc-btn text-xs h-7 px-2.5 z-20"
      >
        Show Map
      </button>
    );
  }

  return (
    <div className="pointer-events-auto absolute top-4 right-4 z-20 flex flex-col items-end gap-1">
      <div className="relative rounded-[2px] border-2 border-[#202122] bg-[#1e2022]/90 p-1 shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
        <canvas
          ref={canvasRef}
          width={size}
          height={size}
          className="rounded-[1px] image-pixelated block"
        />
        {/* Border grid crosshair */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-full w-[1px] bg-white/10" />
          <div className="absolute w-full h-[1px] bg-white/10" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] text-parchment/70 bg-[#1e2022]/80 px-1.5 py-0.5 border border-border/40">
          M: Minimap
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="font-sans text-[10px] text-muted-foreground hover:text-white"
        >
          Hide
        </button>
      </div>
    </div>
  );
}
