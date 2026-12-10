import { DOUBLE_TAP_MS } from "@/game/engine/GameConfig";
import type { MoveInput } from "./PlayerMovement";

const BLOCKED_DEFAULTS = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"]);

/**
 * Records raw keyboard/mouse state. Event handlers only write state;
 * the game stepper reads it once per frame.
 */
export class PlayerInput {
  private readonly keys = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private lastSpace = 0;
  private flyToggleRequested = false;
  private target: HTMLElement | null = null;

  constructor(private readonly isActive: () => boolean) {}

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.isActive()) return;
    if (BLOCKED_DEFAULTS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === "KeyF") this.flyToggleRequested = true;
    if (e.code === "Space") {
      const now = performance.now();
      if (now - this.lastSpace < DOUBLE_TAP_MS) {
        this.flyToggleRequested = true;
        this.lastSpace = 0;
      } else {
        this.lastSpace = now;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.target || document.pointerLockElement !== this.target) return;
    this.lookX += e.movementX;
    this.lookY += e.movementY;
  };

  private onBlur = () => this.keys.clear();

  attach(target: HTMLElement): void {
    this.target = target;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("mousemove", this.onMouseMove);
  }

  detach(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("mousemove", this.onMouseMove);
    this.target = null;
    this.keys.clear();
  }

  clear(): void {
    this.keys.clear();
    this.lookX = 0;
    this.lookY = 0;
  }

  /** Merged movement axes for this frame. */
  readMove(): MoveInput {
    const k = this.keys;
    const forward = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const strafe = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    return {
      forward,
      strafe,
      up: k.has("Space"),
      down: k.has("ShiftLeft") || k.has("ShiftRight"),
    };
  }

  consumeLook(): [number, number] {
    const out: [number, number] = [this.lookX, this.lookY];
    this.lookX = 0;
    this.lookY = 0;
    return out;
  }

  consumeFlyToggle(): boolean {
    const v = this.flyToggleRequested;
    this.flyToggleRequested = false;
    return v;
  }
}
