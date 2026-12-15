# Audit sécurité et robustesse — Story Creator

Date : 2026-12-15. Périmètre : application desktop Tauri 2 (`src-tauri/`), frontend Astro/React (`src/`), workflows CI/release, dépendances Rust (`src-tauri/Cargo.lock`) et scripts de packaging. Objectif : vérifier les clés API, la validation des URLs (SSRF), les téléchargements, les chemins projet (path traversal), les permissions Tauri, les erreurs réseau et les fichiers temporaires.

## 1. Vérifications automatisées

- `cargo audit --file src-tauri/Cargo.lock` : **0 vulnérabilité connue** après correctif ; 4 avertissements « unmaintained » transitoires (`chrono`, `zbus_names`, `zvariant`, `zvariant_derive`).
- Suite Rust : 64 tests actifs + 7 smoke réseau ignorés, dont `security::tests*` (SSRF, chemins, navigation), `storage` (import zip, symlinks, limites), `secrets` (keyring/fallback), `jobs`, `providers`, `render`, `qa`.
- CI `.github/workflows/ci.yml` : lint, typecheck, tests front, build front, `cargo fmt --check`, `cargo clippy`, `cargo test --locked`, build Tauri Linux.

## 2. Constats et correctifs

| Sévérité | Finding | Statut |
| --- | --- | --- |
| Critique (RUSTSEC-2026-0369) | `zip` 2.6.1 : application de permissions Unix à travers des symlinks hors du dossier de destination | **Corrigé** : passage à `zip` 9.9.0 (Cargo.toml/Cargo.lock) |
| Élevée (RUSTSEC-2026-0367) | `zip` 2.6.1 : conservation des bits SUID/SGID à l'extraction | **Corrigé** : `zip` 9.9.0 |
| Élevée (RUSTSEC-2026-0429) | `zip` 2.6.1 : `ZipArchive::extract` avorte sur symlink avec taille déclarée énorme | **Corrigé** : `zip` 9.9.0 ; l'application n'appelle pas `extract()`, elle extrait elle-même uniquement `media/` |
| Élevée (RUSTSEC-2026-0368) | `zip` 2.6.1 : `extract()` crée des symlinks hors destination | **Corrigé** : `zip` 9.9.0 + extraction manuelle sans symlinks |
| Moyenne (RUSTSEC-2026-0545 / 2026-0548) | `zip` 2.6.1 : AES sans vérification du tag, noms locaux divergents | **Corrigé** : `zip` 9.9.0 ; archives projet lues en deflate sans AES |
| Élevée (correctif de durcissement) | Sidecars macOS : `evermeet.cx/getrelease/zip` renvoie HTTP 410 et `osxexperts.net` ne répond plus → build release cassé | **Corrigé** : `fetch-ffmpeg.mjs` télécharge les builds statiques GPL `eugeneware/ffmpeg-static` b6.1.1 pour `darwin-arm64`/`darwin-x64` (vérifié 200 et binaire décompressé) |
| Faible | Test `reports_missing_binaries` dépendant du PATH système (échouait si ffmpeg installé) | **Corrigé** : chemin PATH injectable dans `binaries.rs`, test isolé |
| Info | Avertissements « unmaintained » `chrono`, `zbus_names`/`zvariant` | **Accepté** : aucun correctif disponible ; dépendances transitoires (keyring/zbus sur Linux). À surveiller au prochain `cargo audit`. |

## 3. Contrôles vérifiés (pas de finding high/critical)

- **Clés API / secrets** : stockage keyring OS (`secrets.rs`), aucune clé dans SQLite, manifests, exports ou logs ; fallback variables d'environnement documenté pour le développement ; redaction des clés sensibles dans `trackedInvoke`/DebugPanel (`debug-events.ts`, test front dédié) ; commandes provider ne renvoient que des clés masquées.
- **Permissions Tauri** : `withGlobalTauri: false`, CSP stricte en production, `devCsp` limitée à `localhost:3000` + IPC, `object-src 'none'`, `base-uri`/`form-action` restreints ; capability unique `main` avec `core:default`, `log:default`, `mcp-bridge:default` (plugin enregistré uniquement en `debug_assertions`, WebSocket lié à `127.0.0.1:9223`) et `notification:allow-is-permission-granted` (requis par le script d'init du plugin notification pour lire le statut ; aucun `notify`/`request_permission` JS autorisé) ; aucune permission JS updater/opener.
- **Navigation / liens externes** : `ExternalLinkGuard` React + plugin Rust `external_navigation_plugin` synchronisés, validation centralisée `security::validate_external_url`, schémas limités à `http(s)`, `mailto`, `tel`, identifiants refusés.
- **SSRF / réseau** : `validate_outbound_url` (http(s), identifiants refusés, IP privées/boucle locale/link-local/CGNAT/ULA/multicast/documentation bloquées, hôtes `.local`/`.internal`/`.home.arpa` refusés, HTTP limité à loopback), `validate_url_resolution` (rejet des noms résolvant vers une IP privée), redirections limitées à 3 sauts de même origine (`ai_http.rs`), téléchargements d'images distants HTTPS uniquement, data URI images limitées à 8 Mo, réponses binaires plafonnées.
- **Chemins / archives** : `validate_id_component`, `validate_relative_path` (pas de `..`, pas d'absolu, pas d'antislash, racines `media`/`out`), containment canonique anti-symlink, lecture plafonnée ; import zip borné (10 000 entrées, 5 Mo manifeste, 200 Mo/fichier, 500 Mo décompressé), liens symboliques refusés, seules les entrées `media/` sont écrites, chemins d'assets revalidés, rollback en cas d'échec.
- **Processus / ffmpeg** : `Command::new` avec arguments séparés (jamais de shell), chemins binaires validés (fichier régulier exécutable), styles d'animation/sous-titres filtrés sur listes blanches, polices et couleurs ASS assainies contre l'injection de lignes de style.
- **Fichiers temporaires / écritures** : écritures atomiques (`.tmp` + rename) pour manifeste, cache images et médias ; nettoyage des fichiers orphelins ; archives de téléchargement ffmpeg nettoyées dans un `finally`.
- **Gestion d'erreurs** : erreurs sérialisées `{ code, message }`, retries/backoff bornés sur 402/429/5xx et timeouts, corps d'erreur tronqué, aucun secret dans les messages.

## 4. Risques résiduels acceptés (documentés)

- **Rebinding DNS** : la résolution est contrôlée avant la requête mais `reqwest` résout à nouveau au moment de la connexion ; fenêtre résiduelle difficile à éliminer sans résolveur personnalisé. Accepté pour une application locale mono-utilisateur.
- **Annulation de rendu coopérative** : un job annulé pendant un processus ffmpeg attend sa fin (pas de kill du processus enfant).
- **QA filigrane** : détection basée sur les marqueurs de revue visuelle, pas de vision par ordinateur.
- **MCP Bridge** : en build debug uniquement, WebSocket non authentifié mais lié à `127.0.0.1` et sans en-tête `Origin` accepté ; ne pas exposer le port 9223 sur un réseau non fiable. `withGlobalTauri` reste `false`, donc la capture IPC côté webview via l'API globale n'est pas activée ; les outils UI/backend fonctionnent via le bridge.
- **Fallback clés par variables d'environnement** : pratique de développement ; en production, utiliser le keyring OS.

## 5. Commandes de vérification

```bash
bun run fetch:ffmpeg  # sidecars requis par build.rs/cargo test
cargo audit --file src-tauri/Cargo.lock
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --locked
CARGO_PROFILE_DEV_DEBUG=0 cargo test --manifest-path src-tauri/Cargo.toml --locked -j 1
bun run lint && bun run typecheck && bun test && bun run build
```
