import { useNavigate } from "@tanstack/react-router";
import { Dices, Play, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent, useEffect } from "react";
import { PixelArt, SPRITES } from "@/components/decor/PixelArt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WorldType } from "@/game/world/TerrainGenerator";
import { cn } from "@/lib/utils";
import { randomSeedString } from "@/utils/seed";
import { SEASONS, type Season } from "@/types/seasons";
import { listSavedWorlds, deleteSavedWorld, type SavedWorldMetadata } from "@/game/world/WorldStorage";

const FLAT_ICON = [
  "..........",
  "..........",
  "..........",
  "..........",
  "oooooooooo",
  "oGGGGGGGGo",
  "ogGgGGgGgo",
  "oDDdDDDdDo",
  "oDdDDdDDDo",
  "oooooooooo",
];

const TYPES: { id: WorldType; label: string; hint: string; icon: readonly string[] }[] = [
  { id: "procedural", label: "Procedural", hint: "Hills, rivers, forests & peaks", icon: SPRITES.grassBlock },
  { id: "flat", label: "Flat", hint: "An open building plain", icon: FLAT_ICON },
];

const SEASON_OPTIONS: { id: Season; name: string; img: string; desc: string }[] = [
  { id: "spring", name: "Spring", img: "/seasons/spring.jpg", desc: "Sakura blossoms, pink breezes & water pools" },
  { id: "summer", name: "Summer", img: "/seasons/summer.jpg", desc: "Lush birch/oak canopies, riverbeds & waterfalls" },
  { id: "autumn", name: "Autumn", img: "/seasons/autumn.jpg", desc: "Golden flower plains, glowing amber sun & mountains" },
  { id: "winter", name: "Winter", img: "/seasons/winter.jpg", desc: "Snowy peaks, frosted pine forests & cascade falls" },
];

const label = "font-display text-xs font-semibold uppercase tracking-[0.16em] text-lantern-soft";

export function WorldCreation() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"list" | "create">("list");
  const [savedWorlds, setSavedWorlds] = useState<SavedWorldMetadata[]>([]);
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);

  // New world state
  const [name, setName] = useState("My Voxel World");
  const [seed, setSeed] = useState(() => randomSeedString());
  const [type, setType] = useState<WorldType>("procedural");
  const [season, setSeason] = useState<Season>("spring");

  useEffect(() => {
    const list = listSavedWorlds();
    setSavedWorlds(list);
    if (list.length > 0 && !selectedWorldId) {
      setSelectedWorldId(list[0]!.id);
    }
  }, [tab]);

  const handlePlaySelected = () => {
    const target = savedWorlds.find((w) => w.id === selectedWorldId);
    if (!target) return;
    navigate({
      to: "/play",
      search: { name: target.name, seed: target.seed, type: target.type, season: target.season },
    });
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteSavedWorld(id);
    const updated = listSavedWorlds();
    setSavedWorlds(updated);
    if (selectedWorldId === id) {
      setSelectedWorldId(updated[0]?.id ?? null);
    }
  };

  const submitCreate = (e: FormEvent) => {
    e.preventDefault();
    const finalSeed = seed.trim() || randomSeedString();
    navigate({
      to: "/play",
      search: { name: name.trim() || "Untitled World", seed: finalSeed, type, season },
    });
  };

  if (tab === "list") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-2">
          <p className="font-display text-xs font-semibold uppercase tracking-wider text-parchment">
            Select a World ({savedWorlds.length})
          </p>
          <Button
            type="button"
            variant="stone"
            size="sm"
            onClick={() => setTab("create")}
            className="h-8 gap-1.5 text-xs text-parchment hover:border-lantern"
          >
            <Plus className="size-3.5" />
            Create New World
          </Button>
        </div>

        {savedWorlds.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center border-2 border-dashed border-border/60 rounded-[var(--radius)] p-4">
            <p className="font-sans text-sm text-muted-foreground mb-3">No saved worlds found.</p>
            <Button
              type="button"
              variant="hero"
              onClick={() => setTab("create")}
              className="h-10 text-xs font-bold uppercase tracking-wider"
            >
              Create Your First World
            </Button>
          </div>
        ) : (
          <div className="max-h-[36vh] space-y-2 overflow-y-auto pr-1">
            {savedWorlds.map((w) => {
              const isSelected = selectedWorldId === w.id;
              const theme = SEASONS[w.season] ?? SEASONS.spring;
              return (
                <div
                  key={w.id}
                  onClick={() => setSelectedWorldId(w.id)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-[var(--radius)] border p-3 transition-all",
                    isSelected
                      ? "border-lantern bg-card/90 shadow-[0_2px_12px_rgba(255,200,80,0.15)]"
                      : "border-border/60 bg-stone-dark/50 hover:border-border hover:bg-stone-dark/80",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={theme.previewImage}
                      alt={w.season}
                      className="size-12 rounded-[2px] border border-border object-cover shrink-0"
                    />
                    <div>
                      <p className="font-display text-sm font-bold text-parchment leading-tight">{w.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                        Seed: {w.seed} · <span className="capitalize text-lantern">{w.season}</span> · {w.type}
                      </p>
                      <p className="font-sans text-[10px] text-muted-foreground/75 mt-0.5">
                        Played {new Date(w.lastPlayedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleDelete(w.id, e)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-red-400 hover:bg-stone-dark"
                      aria-label="Delete world"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            type="button"
            variant="hero"
            disabled={!selectedWorldId}
            onClick={handlePlaySelected}
            className="h-11 text-xs font-bold uppercase tracking-widest gap-2"
          >
            <Play className="size-4 fill-current" />
            Play Selected World
          </Button>
          <Button
            type="button"
            variant="stone"
            onClick={() => setTab("create")}
            className="h-11 text-xs font-bold uppercase tracking-wider"
          >
            Create New World
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submitCreate} className="space-y-4">
      <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
        <p className="font-display text-xs font-semibold uppercase tracking-wider text-parchment">
          New World Configuration
        </p>
        <button
          type="button"
          onClick={() => setTab("list")}
          className="text-xs text-lantern underline hover:text-parchment"
        >
          Back to saved worlds
        </button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="world-name" className={label}>World Name</label>
        <Input
          id="world-name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          className="h-10 rounded-[var(--radius)] border-border bg-input font-sans text-sm text-parchment focus-visible:border-lantern"
        />
      </div>

      {/* Seasonal Atmosphere Selection (Visual Reference Cards) */}
      <div className="space-y-1.5">
        <label className={label}>Select Season & Atmosphere</label>
        <div className="grid grid-cols-2 gap-2">
          {SEASON_OPTIONS.map((s) => {
            const isSelected = season === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSeason(s.id)}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-[var(--radius)] border text-left transition-all group",
                  isSelected
                    ? "border-lantern ring-2 ring-lantern/30 bg-card/90"
                    : "border-border/60 bg-stone-dark/50 hover:border-border hover:bg-stone-dark/80",
                )}
              >
                <div className="relative h-16 w-full overflow-hidden bg-stone-dark">
                  <img
                    src={s.img}
                    alt={s.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <span className="absolute bottom-1 left-2 font-display text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    {s.name}
                  </span>
                </div>
                <div className="p-1.5">
                  <p className="line-clamp-2 text-[10px] leading-tight text-muted-foreground">{s.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="world-seed" className={label}>World Seed</label>
        <div className="flex gap-2">
          <Input
            id="world-seed"
            value={seed}
            maxLength={40}
            onChange={(e) => setSeed(e.target.value)}
            className="h-10 rounded-[var(--radius)] border-border bg-input font-mono text-sm tracking-wider text-parchment focus-visible:border-lantern"
          />
          <Button
            type="button"
            variant="stone"
            className="h-10 w-10 shrink-0 p-0 hover:border-lantern/60"
            onClick={() => setSeed(randomSeedString())}
            aria-label="Random seed"
          >
            <Dices className="size-4" />
          </Button>
        </div>
      </div>

      <fieldset className="space-y-1.5">
        <legend className={cn(label, "mb-1")}>World Generator</legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map(({ id, label: typeLabel, hint, icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setType(id)}
              aria-pressed={type === id}
              className={cn(
                "group relative flex flex-col items-start gap-1 rounded-[var(--radius)] border p-2.5 text-left transition-all",
                type === id
                  ? "border-lantern bg-card/90 shadow-[0_2px_12px_rgba(255,200,80,0.15)]"
                  : "border-border/60 bg-stone-dark/50 hover:border-border hover:bg-stone-dark/80",
              )}
            >
              <PixelArt rows={icon} scale={2} className="mb-0.5" />
              <span className="block font-display text-xs font-bold uppercase tracking-wider text-parchment">{typeLabel}</span>
              <span className="block text-[10px] leading-tight text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <Button type="submit" variant="hero" className="h-11 w-full text-xs font-bold uppercase tracking-widest mt-2">
        Create & Enter World
      </Button>
    </form>
  );
}
