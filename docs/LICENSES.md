# Licences des composants tiers

Ce document recense les composants tiers embarqués ou téléchargés par Story Creator. Il ne constitue pas un avis juridique : vérifier les licences à jour auprès des sources indiquées avant toute redistribution.

## Binaires ffmpeg / ffprobe (sidecars)

Les binaires ne sont pas versionnés dans le dépôt : `bun run fetch:ffmpeg` les télécharge dans `src-tauri/binaries/` (ignoré par Git), puis ils sont empaquetés comme sidecars Tauri.

| Plateforme | Source | Version | Licence / obligations |
| --- | --- | --- | --- |
| Linux / Windows | [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds/releases) (`ffmpeg-n9.1-latest-{linux,win}64-gpl-9.1`) | FFmpeg 9.1 (build GPL) | Build GPLv3 (active `--enable-gpl`, inclut `libx264`/`libx265` GPL). Redistribution du binaire : fournir/indiquer le code source correspondant et les termes GPLv3. |
| macOS arm64 / x64 | [eugeneware/ffmpeg-static](https://github.com/eugeneware/ffmpeg-static/releases/tag/b6.1.1) (`ffmpeg-darwin-*.gz`, `ffprobe-darwin-*.gz`) | FFmpeg 6.1.1 (build statique GPL) | Build GPL (inclut `libx264`). Conserver la licence et l'offre de source du projet amont ; voir `LICENSE`/`README` de la release `b6.1.1`. |

- Les builds GPL impliquent des obligations de redistribution (notice de licence, accès au code source correspondant) dès que l'application est distribuée avec les binaires. Si une distribution non-GPL est nécessaire, remplacer les sidecars par un build avec `libopenh264` (BSD) ou une licence commerciale H.264 et adapter `fetch-ffmpeg.mjs`.
- H.264 : selon les juridictions, l'utilisation/distribution d'un encodeur H.264 peut impliquer des redevances de brevets (MPEG LA / Access Advance) ; ce point n'est pas couvert par les licences logicielles ci-dessus.

## Voix et modèles IA

- Aucun modèle de voix (Piper ou autre) n'est embarqué au MVP. La synthèse est réalisée par les fournisseurs configurés par l'utilisateur (OpenRouter, FreeLLMAPI, OpenAI-compatible : ElevenLabs, Gemini TTS, Azure MAI-Voice, Kokoro, Voxtral, etc.).
- Les conditions d'utilisation des voix, la propriété des contenus générés et les restrictions commerciales relèvent du contrat de chaque fournisseur et des licences des modèles sous-jacents.
- Les prompts/images générés dépendent des modèles choisis par l'utilisateur ; vérifier leurs licences respectives.

## Polices

- Aucune police n'est embarquée dans l'application. Les sous-titres ASS référencent des polices détectées sur le système (ex. DejaVu Sans fournie par la distribution Linux). L'utilisateur doit disposer des droits d'utilisation et d'incorporation des polices qu'il sélectionne.
- Les polices utilisées lors d'un rendu restent la responsabilité de l'utilisateur final.

## Dépendances logicielles

- Frontend : Astro, React, Tauri API, Tailwind CSS, shadcn/ui, lucide-react, dnd-kit, zod, etc. (voir `bun.lock`).
- Backend Rust : Tauri 2, rusqlite, zip, reqwest, genai, keyring, tokio, etc. (voir `src-tauri/Cargo.lock`).
- `tauri-plugin-mcp-bridge` est utilisé uniquement en build de développement pour le contrôle par l'agent MCP ; il reste compilé dans le binaire mais n'est enregistré qu'en `debug_assertions` (voir [SECURITY_AUDIT.md](SECURITY_AUDIT.md)).

Chaque dépendance conserve sa licence ; utiliser les outils d'inventaire (`cargo license`, `bun pm ls`) avant une distribution binaire.
