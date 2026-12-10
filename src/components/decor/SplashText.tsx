import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const SPLASHES = [
  "Now with trees!",
  "100% blocks!",
  "Grown from a seed!",
  "Also try flying!",
  "Infinite hills!",
  "Build anything!",
  "Pixel perfect!",
  "So many cubes!",
  "Touch grass!",
];

/** Bouncy, tilted yellow tagline beside the logo; a new one each visit. */
export function SplashText({ className }: { className?: string }) {
  const [text, setText] = useState(SPLASHES[0]!);
  useEffect(() => {
    setText(SPLASHES[Math.floor(Math.random() * SPLASHES.length)]!);
  }, []);
  return (
    <p
      className={cn(
        "animate-splash pointer-events-none whitespace-nowrap font-display text-[11px] text-splash [text-shadow:2px_2px_0_var(--dirt-dark)] md:text-sm",
        className,
      )}
    >
      {text}
    </p>
  );
}
