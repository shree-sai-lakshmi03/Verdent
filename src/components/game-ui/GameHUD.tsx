import { useEffect, useState } from "react";
import { telemetry, useGame } from "@/store/gameStore";
import { useSettings } from "@/store/settingsStore";
import { worldToChunk } from "@/utils/coordinates";

function Coordinates() {
  const [pos, setPos] = useState({ x: 0, y: 0, z: 0 });
  useEffect(() => {
    const id = window.setInterval(() => setPos({ x: telemetry.x, y: telemetry.y, z: telemetry.z }), 125);
    return () => window.clearInterval(id);
  }, []);
  return (
    <p className="mt-1 font-pixel text-xs tracking-wider text-[#e0e0e0] [text-shadow:1px_1px_0_#000]">
      XYZ {pos.x.toFixed(1)} / {pos.y.toFixed(1)} / {pos.z.toFixed(1)}
      <span className="ml-2.5 text-[#55ffff] [text-shadow:1px_1px_0_#0000aa]">
        Chunk {worldToChunk(pos.x)},{worldToChunk(pos.z)}
      </span>
    </p>
  );
}

/** Unobtrusive in-game overlay: world name, position, crosshair, control hints. */
export function GameHUD({ worldName }: { worldName: string }) {
  const status = useGame((s) => s.status);
  const flying = useGame((s) => s.flying);
  const showCoords = useSettings((s) => s.showCoordinates);
  if (status === "loading") return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none">
      {/* Minecraft F3-style Info Box */}
      <div className="absolute left-3 top-3 border-2 border-[#1e1e1e] bg-[#000000]/65 px-3 py-2 [box-shadow:inset_1px_1px_0_rgba(255,255,255,0.1)]">
        <p className="font-pixel text-sm font-bold tracking-wider text-[#ffff55] [text-shadow:1px_1px_0_#3f3f00]">
          VERDANT · {worldName}
        </p>
        {showCoords && <Coordinates />}
        <p className="mt-1.5 inline-block border border-[#222] bg-[#55ff55]/20 px-2 py-0.5 font-pixel text-[11px] font-bold uppercase tracking-wider text-[#55ff55] [text-shadow:1px_1px_0_#00aa00]">
          Creative · {flying ? "Flying" : "Walking"}
        </p>
      </div>

      {status === "playing" && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="crosshair opacity-90" />
        </div>
      )}

      {/* Minecraft-styled Hotkey Hints */}
      <div className="absolute bottom-3 right-3 border-2 border-[#1e1e1e] bg-[#000000]/65 px-3 py-2 font-pixel text-xs leading-relaxed tracking-wider text-[#e0e0e0] [text-shadow:1px_1px_0_#000] [box-shadow:inset_1px_1px_0_rgba(255,255,255,0.1)]">
        <p><span className="text-[#ffff55]">WASD</span> Move · <span className="text-[#ffff55]">Mouse</span> Look</p>
        <p><span className="text-[#ffff55]">Space</span> Up · <span className="text-[#ffff55]">Shift</span> Down</p>
        <p><span className="text-[#ffff55]">F</span> Fly / Walk · <span className="text-[#ffff55]">Esc</span> Pause</p>
      </div>
    </div>
  );
}
