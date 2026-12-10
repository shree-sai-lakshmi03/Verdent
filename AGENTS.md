<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## VERDANT architecture

- Game rules (terrain, meshing, player physics) live in pure TS under `src/game/{world,rendering/ChunkMesher,player/PlayerMovement}` with no React; they are unit-tested in `src/game/engine.test.ts`.
- `PlayerController` is the single per-frame stepper (stream chunks → input → physics → camera); per-frame state lives in refs/`telemetry`, never React or zustand state.
- `ChunkManager` owns all chunk geometry: one shared atlas texture + one terrain material; chunks mesh only when all 8 neighbours have data so border faces cull correctly.
- Terrain is reproducible from the seed; player edits (later phases) must be stored as a diff on top of generation, not by serialising generated blocks.
- `/play` is `ssr: false` and takes the world as search params (`name`, `seed`, `type`); the menu backdrop is lazy-loaded behind `<ClientOnly>`.
- Dev-only `window.__verdant` exposes `body`, `look`, `start()`, `sim(seconds, input)` and `stats()` for headless checks (pointer lock is unavailable there).
- Settings persist via zustand `persist` with `skipHydration`, rehydrated in `__root` after mount to avoid SSR mismatches.
