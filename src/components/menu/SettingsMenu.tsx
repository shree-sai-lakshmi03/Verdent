import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { SETTINGS_LIMITS, useSettings, type Settings } from "@/store/settingsStore";
import { SEASONS, type Season } from "@/types/seasons";
import { cn } from "@/lib/utils";

type NumericKey = keyof typeof SETTINGS_LIMITS;

const SLIDERS: { key: NumericKey; label: string; format: (v: number) => string }[] = [
  { key: "mouseSensitivity", label: "Mouse Sensitivity", format: (v) => `${v.toFixed(2)}×` },
  { key: "flySpeed", label: "Flight Speed", format: (v) => `${v} blocks/s` },
  { key: "renderDistance", label: "Render Distance", format: (v) => `${v} chunks` },
  { key: "fov", label: "Field of View", format: (v) => `${v}°` },
];

const TOGGLES: { key: keyof Pick<Settings, "shadows" | "showCoordinates">; label: string; hint: string }[] = [
  { key: "shadows", label: "Dynamic Sun Shadows", hint: "Soft directional shadows. Disable for higher performance." },
  { key: "showCoordinates", label: "Display Coordinates", hint: "Position and chunk readout in HUD overlay." },
];

const SEASONS_LIST: Season[] = ["spring", "summer", "autumn", "winter"];

/** Live settings — changes apply immediately and persist in localStorage. */
export function SettingsMenu() {
  const settings = useSettings();
  return (
    <div className="space-y-6">
      {/* Season Selection */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-lantern-soft">
            World Season
          </span>
          <span className="font-mono text-xs uppercase text-lantern">
            {SEASONS[settings.season].name}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {SEASONS_LIST.map((s) => {
            const data = SEASONS[s];
            const active = settings.season === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => settings.update({ season: s })}
                aria-pressed={active}
                className={cn(
                  "flex flex-col items-center justify-center rounded-[var(--radius)] border py-2.5 px-1 text-center transition-[background-color,border-color,transform]",
                  active
                    ? "border-lantern bg-card/90 shadow-[0_2px_12px_oklch(0.83_0.14_75/20%)]"
                    : "border-border/60 bg-stone-dark/40 hover:border-border hover:bg-stone-dark/70",
                )}
              >
                <span className="font-display text-xs font-bold uppercase tracking-wider text-parchment">
                  {data.name}
                </span>
                <span className="mt-0.5 text-[9px] text-muted-foreground">{s === "spring" ? "Sakura" : s === "summer" ? "Forest" : s === "autumn" ? "Amber" : "Snow"}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground font-sans">
          {SEASONS[settings.season].tagline}
        </p>
      </div>

      {/* Numeric Sliders */}
      <div className="space-y-4 border-t border-border/80 pt-4">
        {SLIDERS.map(({ key, label, format }) => {
          const lim = SETTINGS_LIMITS[key];
          return (
            <div key={key} className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="font-sans text-xs font-medium text-parchment">{label}</span>
                <span className="font-mono text-xs text-lantern">{format(settings[key])}</span>
              </div>
              <Slider
                aria-label={label}
                min={lim.min}
                max={lim.max}
                step={lim.step}
                value={[settings[key]]}
                onValueChange={([v]) => settings.update({ [key]: v })}
              />
            </div>
          );
        })}
      </div>

      {/* Toggles */}
      <div className="space-y-3.5 border-t border-border/80 pt-4">
        {TOGGLES.map(({ key, label, hint }) => (
          <label key={key} className="flex cursor-pointer items-center justify-between gap-4">
            <span className="min-w-0">
              <span className="block font-sans text-xs font-medium text-parchment">{label}</span>
              <span className="block text-[11px] leading-relaxed text-muted-foreground">{hint}</span>
            </span>
            <Switch checked={settings[key]} onCheckedChange={(v) => settings.update({ [key]: v })} />
          </label>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <Button variant="stone" size="sm" onClick={settings.reset} className="text-xs">
          Restore Defaults
        </Button>
      </div>
    </div>
  );
}
