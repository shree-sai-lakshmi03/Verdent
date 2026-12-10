import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A minimal, unobtrusive bottom status footer for the main menu. */
export function GroundStrip({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <footer
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-10 items-center justify-between px-6 text-xs text-parchment/70 select-none",
        className,
      )}
      aria-hidden={!children}
    >
      <div className="flex w-full items-center justify-between pointer-events-auto">
        {children}
      </div>
    </footer>
  );
}
