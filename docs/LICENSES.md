# Licences et composants tiers

Date : 2026-12-15. Ce document est un inventaire technique, pas un avis juridique : vérifier les licences à jour auprès des sources avant toute distribution.

## Licence de l'application

Story Creator est distribué sous licence **MIT** (voir [`LICENSE`](../LICENSE)). Les composants tiers restent sous leurs licences respectives ; les obligations ci-dessous s'appliquent dès qu'un binaire est distribué.

## Décisions de conformité (STO-46)

- **Application** : MIT (open source).
- **Moteur TTS local** : binaire `piper` officiel 1.8.0 (OHF-Voice/piper1-gpl) **GPL-3.0-or-later** + phonémiseur espeak-ng **GPL-3.0**, lancé en **processus séparé** (sidecar) : acceptable en agrégation avec l'application MIT à condition de fournir la licence, les notices et le code source correspondant du binaire (ou une offre écrite de fourniture). Le modèle et les voix ne sont **pas** embarqués dans l'installeur : ils sont téléchargés à la demande dans les données de l'application. Plan B sans GPL : `sherpa-onnx` (Apache-2.0) + Kokoro-82M (Apache-2.0) / voix CC-BY.
- **Sidecars ffmpeg/ffprobe** : builds **GPL** (BtbN GPLv3 pour Linux/Windows, eugeneware/ffmpeg-static GPL pour macOS), processus séparés lancés avec des arguments contrôlés. Si distribués : joindre la licence GPLv3, l'offre de source amont et les notices ; alternative non-GPL possible via build `libopenh264` (BSD) ou licence commerciale H.264, et tenir compte des brevets H.264 selon la juridiction.
- **Voix Piper téléchargeables (catalogue `local_tts.rs`)** :
  - `fr_FR-siwis-medium` : **CC-BY 4.0** (SIWIS, Université d'Édimbourg ; attribution affichée dans Réglages → Voix et ci-dessous).
  - `fr_FR-mls-medium` : **CC-BY 4.0** (MLS ; attribution affichée).
  - `fr_FR-gilles-low` : **CC0**.
  - Exclues du catalogue : `fr_FR-tom-medium` (**AGPLv3**) et `fr_FR-upmc-medium` (CC BY-SA 4.0, non proposée par défaut).
- **Kokoro / Supertonic (plan B non embarqué)** : Kokoro-82M Apache-2.0, voix `ff_siwis` CC-BY 4.0 ; Supertonic 3 modèle OpenRAIL-M (restrictions d'usage) et dépôt archivé → ne pas embarquer.
- **Voix cloud** : aucun modèle embarqué ; l'utilisateur configure ses fournisseurs (FreeLLMAPI, OpenRouter, OpenAI-compatible) et reste soumis à leurs conditions.

### Attribution CC-BY 4.0 (voix SIWIS)

> Voix française SIWIS (Speech Interaction with Wikipedia and Siri), Université d'Édimbourg, licence Creative Commons Attribution 4.0 International (CC-BY 4.0), https://datashare.is.ed.ac.uk/handle/10283/2353 — utilisée via le modèle Piper `fr_FR-siwis-medium`.

## Inventaire des composants distribués

### Binaires / sidecars

| Composant | Source | Licence |
| --- | --- | --- |
| `piper` (sidecar TTS local, non embarqué dans l'installeur) | OHF-Voice/piper1-gpl 1.8.0 | GPL-3.0-or-later (espeak-ng GPL-3.0) |
| `ffmpeg`/`ffprobe` Linux/Windows | BtbN/FFmpeg-Builds `ffmpeg-n9.1-latest-*-gpl-9.1` | GPLv3 (inclut libx264/libx265 GPL) |
| `ffmpeg`/`ffprobe` macOS | eugeneware/ffmpeg-static b6.1.1 | GPL (build statique, libx264) |

### Modèles et voix téléchargés à la demande

| Modèle | Licence | Taille | URL / SHA-256 (voir `src-tauri/src/local_tts.rs`) |
| --- | --- | --- | --- |
| `fr_FR-siwis-medium` | CC-BY 4.0 | 63 221 984 o + config 6 369 o | HuggingFace `rhasspy/piper-voices`, hash vérifié |
| `fr_FR-mls-medium` | CC-BY 4.0 | 76 733 750 o + config 7 036 o | HuggingFace `rhasspy/piper-voices`, hash vérifié |
| `fr_FR-gilles-low` | CC0 | 63 104 526 o + config 4 158 o | HuggingFace `rhasspy/piper-voices`, hash vérifié |

### Dépendances Rust directes (`src-tauri/Cargo.toml`)

| Crate | Licence |
| --- | --- |
| tauri, tauri-build, tauri-plugin-dialog, tauri-plugin-log, tauri-plugin-notification, tauri-plugin-opener, tauri-plugin-single-instance, tauri-plugin-updater | Apache-2.0 OR MIT |
| tauri-plugin-mcp-bridge (dev uniquement enregistré, compilé) | MIT |
| serde, serde_json, tokio, uuid, zip, rusqlite, log, futures, chrono, base64, sha2, reqwest, keyring, genai, tempfile (dev) | MIT / Apache-2.0 (rusqlite, tokio, zip : MIT) |

### Dépendances JS directes (`package.json`)

| Paquet | Licence |
| --- | --- |
| astro, react, react-dom, @astrojs/react, @base-ui/react, @dnd-kit/*, tailwindcss, @tailwindcss/vite, lucide-react (ISC), zod, cn, class-variance-authority (Apache-2.0), shadcn, tw-animate-css, sonner/next-themes (retirés), @tauri-apps/api & CLI (Apache-2.0 OR MIT), @tauri-apps/plugin-log, @tauri-apps/plugin-opener | MIT / Apache-2.0 / ISC |
| @fontsource-variable/inter | OFL-1.1 |
| Outils de développement : typescript (Apache-2.0), eslint, prettier, @testing-library/react, @happy-dom/global-registrator, @types/*, globals, typescript-eslint, plugins eslint/prettier | MIT / Apache-2.0 |

Les notices complètes de toutes les dépendances transitives peuvent être générées avant release avec `cargo license` (Rust) et `bun pm ls` + lecture des `node_modules/*/package.json` (JS). Une page **Réglages → Licences** dans l'application rappelle ces licences et attributions.

### Polices

Les sous-titres ASS référencent les polices système (ex. DejaVu Sans). L'application n'embarque que la police d'interface Inter (OFL-1.1 via `@fontsource-variable/inter`) ; l'utilisateur reste responsable des polices qu'il utilise dans ses rendus.
