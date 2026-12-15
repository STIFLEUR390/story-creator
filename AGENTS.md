# AGENTS.md

Astro 7 + React 19 frontend inside a Tauri 2 desktop app. Package manager is Bun (`bun.lock`); do not create npm/pnpm/yarn lockfiles (they are ignored).

## Commands

- `bun install` — dependencies (Node >= 22.23.4).
- `bun run dev` — Astro only, browser at `http://localhost:3000`.
- `bun run tauri dev` — full desktop app (runs `bun run dev` as `beforeDevCommand`).
- `bun run build` / `bun run tauri build` — web build to `dist/` / desktop bundle.
- `bun run lint`, `bun run typecheck` (`astro check`), `bun run format` (Prettier covers only `*.{ts,tsx,astro}`).
- No test framework is configured; verify with lint, typecheck, and build.

## Layout and wiring

- `src/pages/index.astro` mounts `DashboardShell` (`src/components/dashboard-shell.tsx`) with `client:load`; that is the shadcn dashboard block (sidebar, table, chart, sample `src/app/dashboard/data.json`).
- `src/layouts/main.astro` wires global CSS, `ExternalLinkGuard`, and `DebugPanel` (dev only).
- Rust lives in `src-tauri/src/lib.rs` (crate `tauri-native`, lib `tauri_native_lib`); register Tauri commands in `invoke_handler` there. Frontend calls `greet` via `trackedInvoke` in `src/components/greet.tsx`.
- Use `trackedInvoke` / `trackedEmit` from `src/lib/tauri.ts` instead of raw Tauri `invoke`/`emit` so calls appear in the dev `DebugPanel` (custom event `ctui:debug`).
- Aliases from `tsconfig.json` / `components.json`: `@/components`, `@/components/ui`, `@/lib`, `@/hooks`. shadcn style `base-nova`, Tailwind v4 with CSS vars in `src/styles/global.css` (no Tailwind config file).

## Workflow and Kaneo

- Main branch is `master`.
- Every Kaneo task or other technical task must end with a commit and push to the main branch.
- Always check GitHub Actions results after pushing (`gh run list` / `gh run watch`); fix failures before considering the task done.
- Kaneo MCP project binding: workspace `GAiYlKA3Nr2yEh3Ea40IY0f0tvK4rjQ0`, project id `n7dn15nl1f9mlh18dx2auqw6`.

## Gotchas

- Tauri window starts hidden (`"visible": false` in `src-tauri/tauri.conf.json`) and is shown when the main webview fires `PageLoadEvent::Finished` in `lib.rs`; removing that hook makes the app open invisibly.
- External links (`http/https/mailto/tel`, different origin) are intercepted by both the React `ExternalLinkGuard` (via the Rust `open_external_url` command) and Rust `external_navigation_plugin`, validated by `security::validate_external_url`, and opened in the system browser; keep both in sync if changing behavior. Unknown schemes are blocked, and the webview has no `opener` capability.
- Tauri is hardened with `withGlobalTauri: false`, strict production `csp`, dev `devCsp`, and explicit capabilities in `src-tauri/capabilities/default.json`; add permissions there for new plugins/window APIs. `src-tauri/gen/` is generated.
- All trust-boundary checks (IDs, project-relative paths, file size limits, SSRF/DNS checks, settings/binary paths, ASS font/colors, zip import limits) live in `src-tauri/src/security.rs` and must be used for new commands.
- `tauri-plugin-single-instance` must remain the first registered plugin (desktop-only) and refocuses the `main` window. Notifications and updater are Rust-wrapped commands (`notification_*`, `update_check`, `update_install`) without JS plugin capabilities; updater is manual-only (never add startup checks) and release builds require `TAURI_SIGNING_PRIVATE_KEY`. The local signing key must live outside the repo at `/home/herold/.tauri/story-creator.key` (public key in `plugins.updater.pubkey`); never commit private keys.
- Release workflow `.github/workflows/release.yml` runs on `v*` tags or manual dispatch, creates a draft GitHub release, and appends a Windows portable `.exe`. Version comes from `src-tauri/tauri.conf.json` (keep Cargo.toml / package.json versions aligned).
- `.gitignore` ignores `.env*`; `astro.config.mjs` ignores `src-tauri/target` in the Vite watcher.
