import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PanelProps {
  eyebrow?: string;
  title: string;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
}

/** Refined translucent stone panel with subtle gold accents and clean geometric header. */
export function Panel({ eyebrow, title, onClose, children, className }: PanelProps) {
  return (
    <section className={cn("surface animate-rise text-foreground overflow-hidden border-2 border-[#1c1d1e] [box-shadow:inset_2px_2px_0_#5a5b5e,inset_-2px_-2px_0_#1e1f20,0_8px_24px_rgba(0,0,0,0.6)]", className)}>
      <header className="flex items-start justify-between gap-4 border-b-2 border-[#1c1d1e] bg-[#2b2c2e]/90 px-5 pb-3.5 pt-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="font-pixel text-[11px] font-bold uppercase tracking-widest text-[#ffff55] [text-shadow:1px_1px_0_#3f3f00]">
              {eyebrow}
            </p>
          )}
          <h2 className="mt-0.5 truncate font-pixel text-lg font-bold tracking-wider text-[#ffffff] [text-shadow:1px_1px_0_#222] md:text-xl">
            {title}
          </h2>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="grid size-7 shrink-0 place-items-center rounded-[2px] border-2 border-[#1e1f20] border-t-[#636466] border-l-[#636466] bg-[#3e3f42] text-parchment transition-[filter,transform,background-color] hover:bg-destructive/80 hover:text-white active:scale-95"
          >
            <X className="size-3.5" strokeWidth={3} />
          </button>
        )}
      </header>
      <div className="p-5 font-pixel">{children}</div>
    </section>
  );
}
