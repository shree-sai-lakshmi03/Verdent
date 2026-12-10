import { ControlsGuide } from "./ControlsGuide";
import { CheckCircle2, Circle } from "lucide-react";

const PHASES: [string, boolean][] = [
  ["Atmospheric voxel landscape with dynamic sky & shadows", true],
  ["Japanese Cherry Blossom (Sakura) biomes & seasonal environments", true],
  ["Cohesive architectural typography & warm lantern design system", true],
  ["World saving, multi-world management & custom presets", false],
  ["Survival mechanics, block placement & creative inventory", false],
];

export function AboutPanel() {
  return (
    <div className="space-y-6 text-sm leading-relaxed">
      <p className="text-muted-foreground font-sans">
        <strong className="text-parchment font-semibold">VERDANT</strong> is an atmospheric 3D creative voxel sandbox.
        Every world grows procedurally from a seed into rolling valleys, rivers, ancient forests, and snow-capped peaks —
        an open world designed as an endless canvas for quiet exploration and creative architecture.
      </p>

      <div>
        <h3 className="mb-3 font-display text-xs font-semibold uppercase tracking-[0.2em] text-lantern">
          Roadmap &amp; Milestones
        </h3>
        <ul className="space-y-2.5">
          {PHASES.map(([label, done]) => (
            <li key={label} className="flex items-center gap-3">
              {done ? (
                <CheckCircle2 className="size-4 shrink-0 text-moss" />
              ) : (
                <Circle className="size-4 shrink-0 text-muted-foreground/60" />
              )}
              <span className={done ? "text-parchment font-medium" : "text-muted-foreground"}>{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border/80 pt-4">
        <h3 className="mb-3 font-display text-xs font-semibold uppercase tracking-[0.2em] text-lantern">
          Movement &amp; Interaction
        </h3>
        <ControlsGuide />
      </div>
    </div>
  );
}
