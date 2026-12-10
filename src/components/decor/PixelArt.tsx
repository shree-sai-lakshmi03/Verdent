import { cn } from "@/lib/utils";

/** Maps a grid character to a CSS colour (always a design-token var). "." and " " are transparent. */
export type PixelPalette = Record<string, string>;

export const PX: PixelPalette = {
  o: "var(--outline)",
  G: "var(--grass)",
  g: "var(--grass-dark)",
  D: "var(--dirt)",
  d: "var(--dirt-dark)",
  S: "var(--stone)",
  s: "var(--stone-dark)",
  P: "var(--plank)",
  p: "var(--plank-dark)",
  Y: "var(--glow)",
  K: "var(--gold)",
  C: "var(--diamond)",
  L: "var(--lapis)",
  R: "var(--redstone)",
  A: "var(--amethyst)",
  E: "var(--emerald)",
  O: "var(--copper)",
  W: "var(--parchment)",
  y: "var(--splash)",
};

interface PixelArtProps {
  rows: readonly string[];
  palette?: PixelPalette;
  scale?: number;
  className?: string;
}

/** Renders a tiny pixel-art grid as crisp SVG rects (horizontal runs merged). */
export function PixelArt({ rows, palette = PX, scale = 4, className }: PixelArtProps) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const rects: { x: number; y: number; len: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x]!;
      let len = 1;
      while (row[x + len] === ch) len++;
      const fill = palette[ch];
      if (fill) rects.push({ x, y, len, fill });
      x += len;
    }
  });
  return (
    <svg
      className={cn("pixel block", className)}
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden
    >
      {rects.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.len} height={1.02} fill={r.fill} />
      ))}
    </svg>
  );
}

/* ---- Sprite library ---------------------------------------------------- */

export const SPRITES = {
  grassBlock: [
    "oooooooooo",
    "oGGGGGGGGo",
    "oGgGGGgGGo",
    "ogDgDDgDgo",
    "oDDDdDDDDo",
    "oDdDDDDdDo",
    "oDDDDdDDDo",
    "oDDdDDDDDo",
    "oDDDDDDdDo",
    "oooooooooo",
  ],
  chest: [
    "oooooooooo",
    "oPPPPPPPPo",
    "oPpPPPPpPo",
    "oPPPPPPPPo",
    "ooooKKoooo",
    "oPPPKKPPPo",
    "oPpPPPPpPo",
    "oPPPPPPPPo",
    "oppppppppo",
    "oooooooooo",
  ],
  gear: [
    "...oooo...",
    ".oooSSooo.",
    ".oSSSSSSo.",
    "ooSSooSSoo",
    "oSSo..oSSo",
    "oSSo..oSSo",
    "ooSSooSSoo",
    ".oSSSSSSo.",
    ".oooSSooo.",
    "...oooo...",
  ],
  book: [
    ".ooooooooo",
    "oOOOOOOOWo",
    "oOKKKKOOWo",
    "oOOOOOOOWo",
    "oOKKKOOOWo",
    "oOOOOOOOWo",
    "oOOOOOOOWo",
    "oOOOOOOOWo",
    "oOOOOOOOWo",
    ".ooooooooo",
  ],
  lantern: [
    "....oo....",
    "...o..o...",
    "...oooo...",
    "..osssso..",
    ".oSSSSSSo.",
    ".oSKYYKSo.",
    ".oSYWWYSo.",
    ".oSYWWYSo.",
    ".oSYYYYSo.",
    ".oSKYYKSo.",
    ".oSSSSSSo.",
    "..osssso..",
    "...oooo...",
  ],
  diamond: [
    "..ooooo..",
    ".oWCCCCo.",
    "oWCCCCCLo",
    "oCCCCCCLo",
    ".oCCCCLo.",
    "..oCCLo..",
    "...oLo...",
    "....o....",
  ],
  emerald: [
    "...oo...",
    "..oEEo..",
    ".oWEEEo.",
    "oWEEEEgo",
    "oEEEEEgo",
    ".oEEEgo.",
    "..oEgo..",
    "...oo...",
  ],
  banner: [
    "LLLLLLLLLL",
    "LyLLLLLLyL",
    "LLLLyyLLLL",
    "LLLyRRyLLL",
    "LLyRRRRyLL",
    "LLyRRRRyLL",
    "LLLyRRyLLL",
    "LLLLyyLLLL",
    "LLLLGGLLLL",
    "LLLGGGGLLL",
    "LLLLGGLLLL",
    "LyLLGGLLyL",
    "LLLLLLLLLL",
    "LyyyyyyyyL",
    "LLLLLLLLLL",
    "LLLL..LLLL",
    "LLL....LLL",
  ],
  bannerAlt: [
    "AAAAAAAAAA",
    "AAAAAAAAAA",
    "AKAAAAAAKA",
    "AAAAKKAAAA",
    "AAAKCCKAAA",
    "AAKCCCCKAA",
    "AAAKCCKAAA",
    "AAAAKKAAAA",
    "AKAAAAAAKA",
    "AAAAAAAAAA",
    "AWWWWWWWWA",
    "AAAAAAAAAA",
    "AAAA..AAAA",
    "AAA....AAA",
  ],
  poppy: [".RRR.", "RRyRR", ".RRR.", "..g..", ".Gg..", "..gG.", "..g.."],
  dandelion: [".yyy.", "yyKyy", ".yyy.", "..g..", "..gG.", ".Gg..", "..g.."],
  cornflower: [".L.L.", "LLCLL", ".L.L.", "..g..", ".Gg..", "..g..", "..g.."],
  heart: [".oo.oo.", "oRRoRWo", "oRRRRRo", "oRRRRRo", ".oRRRo.", "..oRo..", "...o..."],
} as const;
