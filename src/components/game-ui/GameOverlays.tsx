import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Play, Settings2 } from "lucide-react";
import { GroundStrip } from "@/components/decor/GroundStrip";
import { PixelArt, SPRITES } from "@/components/decor/PixelArt";
import { ControlsGuide } from "@/components/menu/ControlsGuide";
import { Panel } from "@/components/menu/Panel";
import { SettingsMenu } from "@/components/menu/SettingsMenu";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { exitLock, requestLock } from "@/game/player/pointerLock";
import { useGame } from "@/store/gameStore";

async function enterGame() {
  const ok = await requestLock();
  if (!ok) useGame.getState().setLockRefused(true);
}

function LockHint() {
  const refused = useGame((s) => s.lockRefused);
  if (!refused) return null;
  return <p className="text-center text-sm text-splash">The browser needs a moment — click again to continue.</p>;
}

function LoadingScreen({ worldName }: { worldName: string }) {
  const progress = useGame((s) => s.loadProgress);
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-loading">
      <PixelArt rows={SPRITES.grassBlock} scale={5} className="animate-bob mb-5" />
      <p className="font-pixel text-xs tracking-[0.25em] text-splash [text-shadow:1px_1px_0_#000]">Growing your world</p>
      <h2 className="mt-2.5 max-w-[90vw] truncate font-pixel text-xl font-bold tracking-wider text-parchment [text-shadow:2px_2px_0_#000] md:text-2xl">{worldName}</h2>
      <Progress value={progress * 100} className="mt-6 w-64 border border-[#222]" />
      <p className="mt-3 font-pixel text-sm text-parchment/90 [text-shadow:1px_1px_0_#000]">{Math.round(progress * 100)}%</p>
      <GroundStrip />
    </div>
  );
}

function StartOverlay({ worldName }: { worldName: string }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/30">
      <Panel eyebrow="Creative mode" title={worldName} className="w-full max-w-sm">
        <ControlsGuide className="mb-6" />
        <Button variant="hero" className="h-12 w-full" onClick={enterGame}>
          <Play /> Click to play
        </Button>
        <div className="mt-3">
          <LockHint />
        </div>
      </Panel>
    </div>
  );
}

function PauseMenu() {
  const navigate = useNavigate();
  const panel = useGame((s) => s.pausePanel);
  const setPanel = useGame((s) => s.setPausePanel);
  const exit = () => {
    exitLock();
    navigate({ to: "/" });
  };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/45 backdrop-blur-[2px]">
      {panel === "settings" ? (
        <Panel eyebrow="Paused" title="Settings" onClose={() => setPanel("main")} className="w-full max-w-md">
          <SettingsMenu />
        </Panel>
      ) : (
        <Panel eyebrow="Take a breath" title="Game Paused" className="w-full max-w-sm">
          <div className="flex flex-col gap-2.5">
            <Button variant="hero" className="h-11" onClick={enterGame}>
              <Play /> Resume
            </Button>
            <Button variant="stone" className="h-11" onClick={() => setPanel("settings")}>
              <Settings2 /> Settings
            </Button>
            <Button variant="stone" className="h-11" onClick={exit}>
              <ArrowLeft /> Exit to main menu
            </Button>
            <LockHint />
          </div>
          <div className="mt-6 border-t border-border pt-5">
            <ControlsGuide compact />
          </div>
        </Panel>
      )}
    </div>
  );
}

export function GameOverlays({ worldName }: { worldName: string }) {
  const status = useGame((s) => s.status);
  if (status === "loading") return <LoadingScreen worldName={worldName} />;
  if (status === "ready") return <StartOverlay worldName={worldName} />;
  if (status === "paused") return <PauseMenu />;
  return null;
}
