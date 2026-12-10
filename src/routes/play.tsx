import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GameHUD } from "@/components/game-ui/GameHUD";
import { GameOverlays } from "@/components/game-ui/GameOverlays";
import { CreativeHotbar } from "@/components/game-ui/CreativeHotbar";
import { Minimap } from "@/components/game-ui/Minimap";
import { GameWorld, type WorldConfig } from "@/game/engine/GameWorld";
import { useGame } from "@/store/gameStore";
import { BLOCK } from "@/game/blocks/BlockTypes";
import type { Season } from "@/types/seasons";
import { saveWorldMetadata } from "@/game/world/WorldStorage";

function validateWorldSearch(search: Record<string, unknown>): WorldConfig {
  const str = (v: unknown, fallback: string) =>
    typeof v === "string" || typeof v === "number" ? String(v).slice(0, 40) || fallback : fallback;
  const rawSeason = search["season"];
  const validSeasons: Season[] = ["spring", "summer", "autumn", "winter"];
  const season = typeof rawSeason === "string" && validSeasons.includes(rawSeason as Season)
    ? (rawSeason as Season)
    : "spring";

  return {
    name: str(search["name"], "Untitled World"),
    seed: str(search["seed"], "verdant"),
    type: search["type"] === "flat" ? "flat" : "procedural",
    season,
  };
}

export const Route = createFileRoute("/play")({
  ssr: false,
  validateSearch: validateWorldSearch,
  head: () => ({
    meta: [
      { title: "Playing — VERDANT" },
      { name: "description", content: "Explore a procedurally generated voxel world in VERDANT's creative mode." },
      { property: "og:title", content: "Playing — VERDANT" },
      { property: "og:description", content: "Explore a procedurally generated voxel world in VERDANT's creative mode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayPage,
});

function PlayPage() {
  const world = Route.useSearch();
  const status = useGame((s) => s.status);
  const [selectedBlock, setSelectedBlock] = useState<number>(BLOCK.GRASS);
  const [manager, setManager] = useState<any>(null);

  useEffect(() => {
    useGame.getState().reset();
    // Auto-update world metadata on play
    saveWorldMetadata({
      id: world.seed,
      name: world.name,
      seed: world.seed,
      type: world.type,
      season: world.season ?? "spring",
      createdAt: Date.now(),
      lastPlayedAt: Date.now(),
    });
  }, [world.seed, world.type, world.name, world.season]);

  // Number key block selection (1-9)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= 9) {
        const blocks = [
          BLOCK.GRASS,
          BLOCK.DIRT,
          BLOCK.STONE,
          BLOCK.COBBLESTONE,
          BLOCK.WOOD_PLANKS,
          BLOCK.BRICKS,
          BLOCK.STONE_BRICKS,
          BLOCK.GLASS,
          BLOCK.OAK_LOG,
        ];
        const chosen = blocks[num - 1];
        if (chosen !== undefined) {
          setSelectedBlock(chosen);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      className="fixed inset-0 select-none overflow-hidden bg-background"
      data-scene-ready={status !== "loading" ? "" : undefined}
      onContextMenu={(e) => e.preventDefault()}
    >
      <GameWorld
        key={`${world.seed}:${world.type}:${world.season}`}
        world={world}
        selectedBlock={selectedBlock}
        onManagerReady={setManager}
      />
      <GameHUD worldName={world.name} />
      <GameOverlays worldName={world.name} />
    </div>
  );
}
