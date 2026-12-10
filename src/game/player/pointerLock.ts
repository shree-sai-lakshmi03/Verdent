/** Tracks the canvas that owns pointer lock so menus can (re)enter the game. */
let lockTarget: HTMLElement | null = null;

export function registerLockTarget(el: HTMLElement | null): void {
  lockTarget = el;
}

export function getLockTarget(): HTMLElement | null {
  return lockTarget;
}

export function isPointerLockSupported(): boolean {
  return typeof document !== "undefined" && "pointerLockElement" in document;
}

/** Resolves true when the lock was granted. Browsers refuse re-locking ~1s after Esc. */
export async function requestLock(): Promise<boolean> {
  const el = lockTarget;
  if (!el || !isPointerLockSupported()) return false;
  try {
    await el.requestPointerLock();
    return true;
  } catch {
    return false;
  }
}

export function exitLock(): void {
  if (typeof document !== "undefined" && document.pointerLockElement) document.exitPointerLock();
}
