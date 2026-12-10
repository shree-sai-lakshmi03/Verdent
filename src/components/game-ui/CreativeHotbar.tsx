import { useState } from "react";
import { BLOCK } from "@/game/blocks/BlockTypes";
import { cn } from "@/lib/utils";

// Selectable building blocks in hotbar
const HOTBAR_BLOCKS = [
  { id: BLOCK.GRASS, name: "Grass" },
  { id: BLOCK.DIRT, name: "Dirt" },
  { id: BLOCK.STONE, name: "Stone" },
  { id: BLOCK.COBBLESTONE, name: "Cobble" },
  { id: BLOCK.WOOD_PLANKS, name: "Planks" },
  { id: BLOCK.BRICKS, name: "Bricks" },
  { id: BLOCK.STONE_BRICKS, name: "Stone Brick" },
  { id: BLOCK.GLASS, name: "Glass" },
  { id: BLOCK.OAK_LOG, name: "Oak Log" },
];

interface CreativeHotbarProps {
  selectedBlock: number;
  onSelectBlock: (id: number) => void;
}

/**
 * Minecraft-style Creative Hotbar:
 * Centered 9-slot toolbar with active slot indicator and block selection.
 */
export function CreativeHotbar({ selectedBlock, onSelectBlock }: CreativeHotbarProps) {
  return (
    <div className="pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-[2px] border-2 border-[#1a1b1c] bg-[#2d2e30]/90 p-1 shadow-[0_6px_20px_rgba(0,0,0,0.7)]">
      {HOTBAR_BLOCKS.map((b, i) => {
        const isSelected = selectedBlock === b.id;
        return (
          <button
            key={b.id}
            type="button"
            onClick={() => onSelectBlock(b.id)}
            className={cn(
              "relative flex size-11 flex-col items-center justify-between border-2 p-1 text-center transition-all",
              isSelected
                ? "border-white bg-[#4a4c50] shadow-[inset_0_0_8px_rgba(255,255,255,0.2)]"
                : "border-[#1e2022] bg-[#36383a] hover:bg-[#404245]",
            )}
          >
            <span className="font-mono text-[9px] text-muted-foreground self-start leading-none">
              {i + 1}
            </span>
            <span className="font-sans text-[10px] font-bold text-parchment leading-tight truncate max-w-full">
              {b.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
