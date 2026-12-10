import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { PixelArt, SPRITES } from "./PixelArt";

/* Bunting: a rope swagging across the top with pixel pennant flags. */
const FLAG_COLORS = ["bg-redstone", "bg-gold", "bg-grass", "bg-diamond", "bg-lapis", "bg-amethyst", "bg-copper", "bg-emerald"];
const VIEW_W = 1200;
const ROPE_Y = 6;
const SWAGS = [
  { x0: 0, x1: 420, sag: 26 },
  { x0: 420, x1: 820, sag: 22 },
  { x0: 820, x1: 1200, sag: 28 },
];
const FLAGS_PER_SWAG = 7;
const PENNANT =
  "polygon(0 0,100% 0,100% 55%,80% 55%,80% 70%,65% 70%,65% 85%,50% 85%,50% 100%,50% 100%,35% 85%,35% 85%,35% 70%,20% 70%,20% 55%,0 55%)";

function Bunting() {
  const path = SWAGS.map(
    ({ x0, x1, sag }) => `M ${x0} ${ROPE_Y} Q ${(x0 + x1) / 2} ${ROPE_Y + 2 * sag} ${x1} ${ROPE_Y}`,
  ).join(" ");

  let n = 0;
  const flags = SWAGS.flatMap(({ x0, x1, sag }) =>
    Array.from({ length: FLAGS_PER_SWAG }, (_, i) => {
      const t = (i + 0.5) / FLAGS_PER_SWAG;
      const x = x0 + t * (x1 - x0);
      const y = ROPE_Y + 4 * sag * t * (1 - t);
      const slope = (4 * sag * (1 - 2 * t)) / (x1 - x0);
      return { x, y, angle: (Math.atan(slope) * 180) / Math.PI, color: FLAG_COLORS[n++ % FLAG_COLORS.length]!, i: n };
    }),
  );

  return (
    <div className="absolute inset-x-0 top-0 h-24">
      <svg className="absolute inset-x-0 top-0 h-24 w-full" viewBox={`0 0 ${VIEW_W} 96`} preserveAspectRatio="none" aria-hidden>
        <path d={path} fill="none" stroke="var(--outline)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
        <path d={path} fill="none" stroke="var(--plank)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      {flags.map((f) => (
        <div
          key={f.i}
          className="absolute -translate-x-1/2"
          style={{ left: `${(f.x / VIEW_W) * 100}%`, top: f.y - 1, transform: `translateX(-50%) rotate(${f.angle}deg)`, transformOrigin: "top center" }}
        >
          <div
            className="animate-flutter [filter:drop-shadow(2px_0_0_var(--outline))_drop-shadow(-2px_0_0_var(--outline))_drop-shadow(0_2px_0_var(--outline))]"
            style={{ animationDelay: `${-(f.i * 0.37) % 2.8}s` } as CSSProperties}
          >
            <div className={cn("relative h-10 w-7 md:h-12 md:w-8", f.color)} style={{ clipPath: PENNANT }}>
              <div className="absolute inset-x-0 top-0 h-1.5 bg-parchment/35" />
              <div className="absolute left-1/2 top-3 size-2 -translate-x-1/2 bg-parchment/40" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* A chain dangling from the top edge with something hanging from it. */
function Hanging({
  left,
  length,
  delay,
  className,
  children,
  rope = false,
}: {
  left: string;
  length: number;
  delay: number;
  className?: string;
  children: React.ReactNode;
  rope?: boolean;
}) {
  return (
    <div className={cn("absolute top-0", className)} style={{ left }}>
      <div className="animate-sway flex flex-col items-center" style={{ animationDelay: `${delay}s` }}>
        <div
          className={cn(
            "w-1.5 border-x-2 border-outline",
            rope
              ? "bg-[repeating-linear-gradient(180deg,var(--plank)_0_6px,var(--plank-dark)_6px_10px)]"
              : "bg-[repeating-linear-gradient(180deg,var(--stone)_0_5px,var(--stone-dark)_5px_8px)]",
          )}
          style={{ height: length }}
        />
        {children}
      </div>
    </div>
  );
}

function Lantern() {
  return (
    <div className="relative -mt-1">
      <div className="animate-flicker absolute -inset-8 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--glow)_55%,transparent)_0%,transparent_65%)]" />
      <PixelArt rows={SPRITES.lantern} scale={4} className="relative" />
    </div>
  );
}

function Banner({ rows }: { rows: readonly string[] }) {
  return (
    <div className="flex flex-col items-center">
      <div className="bevel h-3 w-[52px] bg-plank" />
      <div className="animate-flutter -mt-0.5 [filter:drop-shadow(2px_0_0_var(--outline))_drop-shadow(-2px_0_0_var(--outline))_drop-shadow(0_2px_0_var(--outline))]">
        <PixelArt rows={rows} scale={4} />
      </div>
    </div>
  );
}

/* Leafy vines creeping down from the top corners. Deterministic so SSR and client match. */
function vineRows(length: number, seed: number): string[] {
  let s = seed;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length }, (_, y) => {
    const c = rand() < 0.5 ? "g" : "G";
    const left = rand() < 0.35 ? (rand() < 0.5 ? "G" : "g") : ".";
    const right = rand() < 0.35 ? (rand() < 0.5 ? "G" : "g") : ".";
    const flower = y > 3 && rand() < 0.06 ? "y" : c;
    return `${left}${flower}${right}`;
  });
}

const VINES = [
  { side: "left-1", len: 34, seed: 7 },
  { side: "left-5", len: 22, seed: 19 },
  { side: "left-9", len: 14, seed: 41 },
  { side: "right-1", len: 30, seed: 3 },
  { side: "right-5", len: 18, seed: 77 },
];

function Vines() {
  return (
    <>
      {VINES.map((v) => (
        <div key={v.seed} className={cn("animate-sway absolute top-0", v.side)} style={{ animationDelay: `${-v.seed * 0.1}s`, animationDuration: "6s" }}>
          <PixelArt rows={vineRows(v.len, v.seed)} scale={5} />
        </div>
      ))}
    </>
  );
}

/** Festive pixel decorations hanging over the front page. Purely decorative. */
export function HangingDecorations() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" aria-hidden>
      <Vines />
      <Hanging left="40%" length={150} delay={-1.2} className="hidden lg:block">
        <Lantern />
      </Hanging>
      <Hanging left="47%" length={90} delay={-2.4} rope className="hidden lg:block">
        <div className="animate-bob">
          <PixelArt rows={SPRITES.grassBlock} scale={5} />
        </div>
      </Hanging>
      <Hanging left="53%" length={190} delay={-0.4} className="hidden lg:block">
        <Lantern />
      </Hanging>
      <Hanging left="59%" length={120} delay={-3.1} rope className="hidden xl:block">
        <div className="animate-bob" style={{ animationDelay: "-1s" }}>
          <PixelArt rows={SPRITES.diamond} scale={5} />
        </div>
      </Hanging>
      <Hanging left="66%" length={70} delay={-1.8} rope className="hidden xl:block">
        <Banner rows={SPRITES.bannerAlt} />
      </Hanging>
      <Hanging left="88%" length={56} delay={-0.9} rope className="hidden md:block">
        <Banner rows={SPRITES.banner} />
      </Hanging>
      <Hanging left="78%" length={160} delay={-2.0} className="hidden md:block">
        <Lantern />
      </Hanging>
      <Bunting />
    </div>
  );
}
