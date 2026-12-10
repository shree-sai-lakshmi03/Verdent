import { cn } from "@/lib/utils";

const CONTROLS: [string, string][] = [
  ["W A S D", "Move"],
  ["Mouse", "Look around"],
  ["Space", "Fly up · jump"],
  ["Shift", "Fly down"],
  ["F  /  Space ×2", "Toggle flying"],
  ["Esc", "Pause"],
];

export function ControlsGuide({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <dl className={cn("grid grid-cols-[auto_1fr] items-center gap-x-3.5", compact ? "gap-y-2 text-xs" : "gap-y-2.5 text-xs", className)}>
      {CONTROLS.map(([key, action]) => (
        <div key={key} className="contents">
          <dt>
            <kbd className="inline-block rounded-[2px] border border-[#1e1f20] border-t-[#6e7073] border-l-[#6e7073] bg-[#2d2e30] px-2 py-0.5 font-pixel text-xs font-bold text-[#ffff55] shadow-xs [text-shadow:1px_1px_0_#2b2b00]">
              {key}
            </kbd>
          </dt>
          <dd className="font-pixel text-xs text-[#cfd2d6] [text-shadow:1px_1px_0_#000]">{action}</dd>
        </div>
      ))}
    </dl>
  );
}
