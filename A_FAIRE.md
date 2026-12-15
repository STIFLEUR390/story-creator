# Reste à vérifier et à mettre à jour

Liste de contrôle manuelle après l'intégration des plugins Tauri (instance unique, notifications, mises à jour manuelles) et le durcissement sécurité.

## 1. Clés et secrets de mise à jour

- [x] Clé privée générée et stockée hors dépôt dans `/home/herold/.tauri/story-creator.key` (clé publique `/home/herold/.tauri/story-creator.key.pub`, alignée avec `plugins.updater.pubkey`) ; sauvegarde dans le dépôt privé `STIFLEUR390/tauri-keys`.
- [x] Secret GitHub `TAURI_SIGNING_PRIVATE_KEY` configuré sur `STIFLEUR390/story-creator` à partir de `/home/herold/.tauri/story-creator.key` (clé sans mot de passe).
- [ ] Si la clé est régénérée avec un mot de passe (`bunx tauri signer generate -w ... -p ...`), ajouter aussi `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` dans les secrets GitHub, et remplacer `plugins.updater.pubkey` dans `src-tauri/tauri.conf.json` par la nouvelle clé publique.
- [x] Aucune clé privée dans le dépôt projet (`~/.tauri/story-creator.key` hors dépôt) ; vérifié dans `git log`.
- [x] Clé sans mot de passe conservée, conformément à la convention des autres projets Tauri (`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` vide).

## 2. Versions et workflow de release

- [x] Aligner les versions : `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` et `Cargo.lock` sont en `0.1.0`.
- [ ] Vérifier que `bundle.createUpdaterArtifacts: true` produit bien les artefacts + fichiers `.sig` sur Windows, macOS et Linux.
- [x] Workflow release : téléchargement des sidecars ffmpeg/ffprobe par cible (`bun run fetch:ffmpeg -- --target=...`) et vérification version/encodeur H.264 avant build.
- [ ] Vérifier que `uploadUpdaterJson: true` publie/agrège correctement `latest.json` pour toutes les plateformes du matrix (Windows NSIS, macOS aarch64/x86_64, Linux AppImage/deb/rpm).
- [ ] Publier une release de test (le workflow crée un draft) puis la publier : l'endpoint `https://github.com/STIFLEUR390/story-creator/releases/latest/download/latest.json` ne fonctionne qu'avec une release publiée.
- [ ] Vérifier le contenu de `latest.json` : version, notes, `pub_date`, URL des bundles et signatures pour chaque plateforme.
- [ ] Vérifier la signature macOS : le workflow utilise actuellement `APPLE_SIGNING_IDENTITY: "-"` (ad-hoc) ; contrôler si une identité Developer ID + notarisation est nécessaire pour les mises à jour macOS.
- [ ] Tester le workflow release avec `workflow_dispatch` avant de taguer une vraie version.

## 3. Mise à jour manuelle (desktop)

- [ ] Confirmer qu'aucune vérification n'est lancée au démarrage : seule la carte **Réglages → Mises à jour** appelle `update_check`.
- [ ] Tester « Vérifier les mises à jour » quand l'application est déjà à jour (message « dernière version »).
- [ ] Installer une version N, publier une version N+1, vérifier la détection, les notes, le téléchargement, la vérification de signature et le redémarrage.
- [ ] Tester le cas erreur réseau / release sans `latest.json` / signature invalide et vérifier le message affiché.
- [ ] Vérifier `requireSignedVersion: true` avec les artefacts produits par la CLI Tauri actuelle (signature liée à la version).
- [ ] Tester l'installation Windows en mode `passive` (fenêtre d'installation, fermeture/relance de l'application).
- [ ] Tester la mise à jour Linux (AppImage / deb selon le paquet installé) et macOS.

## 4. Notifications système (desktop)

- [ ] Lancer `bun run tauri dev` et vérifier la carte **Réglages → Notifications système** (état, activation, test).
- [ ] Tester « Envoyer un test » sur Windows, macOS et Linux (serveur de notifications actif).
- [ ] Vérifier qu'une fin de rendu (`job://updated` → `done`/`error`) déclenche une notification uniquement quand la fenêtre est en arrière-plan, et aucune quand elle est active.
- [ ] Vérifier que la case d'activation est bien persistée après redémarrage.
- [ ] Vérifier qu'une notification échouée ne casse pas la mise à jour de l'état des jobs.

## 5. Instance unique (desktop)

- [ ] Lancer l'application, puis une seconde instance : la fenêtre existante doit être réaffichée, dé-minimisée et focalisée.
- [ ] Vérifier le comportement quand la fenêtre est masquée au démarrage ou réduite dans la barre des tâches.
- [ ] Vérifier que le lancement d'une seconde instance ne crée pas de doublon de base SQLite / jobs.

## 6. Vérifications de build et de packaging

- [x] `cargo fmt --manifest-path src-tauri/Cargo.toml --check`
- [x] `CARGO_PROFILE_DEV_DEBUG=0 cargo test --manifest-path src-tauri/Cargo.toml --locked -j 1` (64 tests OK, 7 smoke ignorés)
- [x] `bun run lint`, `bun run typecheck`, `bun test` (5 tests), `bun run build`
- [x] `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --locked` (avertissements non bloquants)
- [x] `cargo audit --file src-tauri/Cargo.lock` (0 vulnérabilité ; 4 avertissements unmaintained transitoires)
- [ ] `bun run fetch:ffmpeg` puis `bun run tauri build` sur au moins une plateforme.
- [ ] Vérifier que les sidecars `ffmpeg`/`ffprobe` sont bien embarqués et que l'application démarre sans chemins personnalisés.
- [ ] Vérifier le rendu front sur `/`, `/studio` et `/settings` (le serveur Astro de vérification a été arrêté).
- [x] Pages `/`, `/studio`, `/settings`, `/wizard`, `/storyboard` vérifiées dans la WebView desktop via le bridge MCP (voir commentaire Kaneo STO-28/29).
- [ ] Tester les parcours complets de génération IA (voix/images/rendu) dans la WebView desktop avec de vraies clés fournisseur.
- [ ] Vérifier l'absence de régression CSP dans la WebView desktop (production et dev).

## 7. Sécurité et qualité restantes

- [x] `cargo audit` sur `src-tauri/Cargo.lock` : vulnérabilités `zip` 2.6.1 corrigées par `zip` 9.9.0 ; rapport dans [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md).
- [ ] Vérifier que `notification:*` et `updater:*` ne sont pas ajoutés aux capabilities sans nécessité (les commandes Rust validées suffisent).
- [x] CI push/PR ajoutée (`.github/workflows/ci.yml`) : lint, typecheck, `bun test`, build front, cargo fmt/clippy/test, build Tauri Linux avec sidecars.
- [ ] Exécuter les smoke tests réseau réels avec `STORY_CREATOR_API_KEY_FREELLMAPI` et `--ignored` dans un environnement autorisé.
- [ ] Vérifier les points connus laissés en l'état :
  - [ ] L'annulation d'un job de rendu n'interrompt pas un process ffmpeg déjà lancé (annulation coopérative).
  - [ ] La détection de filigrane QA s'appuie sur les marqueurs de revue visuelle, pas sur de la vision par ordinateur.
  - [ ] La résolution DNS est contrôlée avant requête mais reqwest résout à nouveau (risque résiduel de rebinding DNS).
- [x] `README.md`, `docs/ARCHITECTURE.md`, `docs/IPC.md`, `docs/USER_GUIDE.md`, `docs/LICENSES.md` et `docs/SECURITY_AUDIT.md` mis à jour.

## 8. Fonctionnalités de roadmap encore à couvrir

- [x] Phase 6 — UI de production (dashboard projets, assistant, storyboard/rendu, réglages complets).
- [x] Qualité/CI, scripts packaging multi-plateformes, documentation utilisateur et audit sécurité (voir [docs/ROADMAP.md](docs/ROADMAP.md), phase 7) ; validations OS/réels restantes dans les sections 1 à 6.
- [x] Bridge MCP Tauri (`tauri-plugin-mcp-bridge`, debug uniquement) intégré et vérifié avec `mcp-server-tauri`.
- [x] Tâches Kaneo phase 7 (STO-30 à STO-33) traitées et passées à jour ; release réelle à valider avec les secrets GitHub.
