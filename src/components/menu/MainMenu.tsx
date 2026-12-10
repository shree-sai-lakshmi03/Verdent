import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { GroundStrip } from "@/components/decor/GroundStrip";
import { cn } from "@/lib/utils";
import { AboutPanel } from "./AboutPanel";
import { Panel } from "./Panel";
import { SettingsMenu } from "./SettingsMenu";
import { WorldCreation } from "./WorldCreation";

const MenuBackground = lazy(() => import("./MenuBackground"));

type MenuPanel = "play" | "settings" | "about" | null;

/**
 * Classic voxel sandbox logo:
 * Prominent, solid, architectural, with classic blocky 3D depth shadows.
 * Clean and memorable without looking like a cartoon or arcade title.
 */
function Logo() {
  return (
    <div className="relative flex flex-col items-center select-none">
      <h1
        aria-label="VERDANT"
        className="font-pixel text-4xl font-bold tracking-[0.22em] text-[#ffff55] md:text-5xl lg:text-6xl drop-shadow-[0_4px_0_#232620]"
        style={{
          textShadow: `
            0 1px 0 #8ca57c,
            0 2px 0 #6b825c,
            0 3px 0 #526746,
            0 4px 0 #3b4b32,
            0 5px 0 #283322,
            0 6px 0 #192015,
            0 8px 18px rgba(0, 0, 0, 0.7)
          `,
        }}
      >
        VERDANT
      </h1>
      <p className="mt-1.5 font-pixel text-xs tracking-[0.25em] text-[#d4decb] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] md:text-sm">
        An open world. An endless canvas.
      </p>
    </div>
  );
}

interface MenuButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  primary?: boolean;
  active?: boolean;
  className?: string;
}

function MenuButton({ label, onClick, disabled, primary, active, className }: MenuButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "mc-btn",
        primary && "mc-btn-primary",
        active && "border-lantern bg-[#505254]",
        className,
      )}
    >
      <span>{label}</span>
    </button>
  );
}

export function MainMenu() {
  const [panel, setPanel] = useState<MenuPanel>(null);
  const toggle = (p: Exclude<MenuPanel, null>) => setPanel((cur) => (cur === p ? null : p));

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#1c2226]">
      {/* 3D Immersive Voxel World Panorama + 3D Hanging Lanterns */}
      <ClientOnly fallback={null}>
        <Suspense fallback={null}>
          <MenuBackground />
        </Suspense>
      </ClientOnly>

      {/* Subtle atmospheric vignette over 3D background */}
      <div className="pointer-events-none absolute inset-0 bg-radial-[circle_at_center,transparent_35%,rgba(0,0,0,0.45)_100%]" />

      {/* Main Menu Centerpiece or Side Panel Overlay */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-between px-4 pb-12 pt-16 md:pt-20">
        {/* Title area */}
        <header className="animate-rise flex flex-col items-center">
          <Logo />
        </header>

        {/* Central or Modal Panel Content */}
        <div className="flex w-full max-w-sm flex-col items-center gap-2.5 my-auto">
          {panel ? (
            <div className="w-full max-w-md animate-rise max-h-[70vh] overflow-y-auto">
              {panel === "play" && (
                <Panel eyebrow="Singleplayer" title="Create World" onClose={() => setPanel(null)}>
                  <WorldCreation />
                </Panel>
              )}
              {panel === "settings" && (
                <Panel eyebrow="Options" title="Settings" onClose={() => setPanel(null)}>
                  <SettingsMenu />
                </Panel>
              )}
              {panel === "about" && (
                <Panel eyebrow="Information" title="About VERDANT" onClose={() => setPanel(null)}>
                  <AboutPanel />
                </Panel>
              )}
            </div>
          ) : (
            <nav className="flex w-full flex-col gap-2.5 animate-rise" aria-label="Main game menu">
              <MenuButton
                label="Singleplayer"
                primary
                onClick={() => toggle("play")}
              />
              <MenuButton
                label="Multiplayer"
                disabled
              />
              <div className="grid grid-cols-2 gap-2 w-full">
                <MenuButton
                  label="Settings"
                  onClick={() => toggle("settings")}
                />
                <MenuButton
                  label="About"
                  onClick={() => toggle("about")}
                />
              </div>
            </nav>
          )}
        </div>

        {/* Bottom footer status */}
        <GroundStrip>
          <span className="font-mono text-xs text-parchment/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            VERDANT Early Access 0.1
          </span>
          <span className="font-sans text-xs text-parchment/60 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            A 3D Creative Voxel Sandbox
          </span>
        </GroundStrip>
      </main>
    </div>
  );
}
