# Reste à vérifier et à mettre à jour

Liste de contrôle manuelle après l'intégration des plugins Tauri (instance unique, notifications, mises à jour manuelles) et le durcissement sécurité.

## 1. Clés et secrets de mise à jour

- [ ] Récupérer la clé privée générée dans `.env.updater` (fichier ignoré par Git, ne jamais le committer) et la sauvegarder dans un gestionnaire de secrets.
- [ ] Ajouter le contenu de la clé privée dans le secret GitHub `TAURI_SIGNING_PRIVATE_KEY` du dépôt `STIFLEUR390/story-creator`.
- [ ] Si la clé est régénérée avec un mot de passe (`bunx tauri signer generate -w ... -p ...`), ajouter aussi `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` dans les secrets GitHub, et remplacer `plugins.updater.pubkey` dans `src-tauri/tauri.conf.json` par la nouvelle clé publique.
- [ ] Vérifier que `.env.updater` reste ignoré (`git check-ignore -v .env.updater`) et qu'aucune clé privée n'apparaît dans `git log`/GitHub.
- [ ] Décider si la clé actuelle sans mot de passe doit être conservée ou remplacée par une clé protégée par mot de passe.

## 2. Versions et workflow de release

- [ ] Aligner les versions avant la première release : `package.json` est en `0.0.1`, `src-tauri/Cargo.toml` et `src-tauri/tauri.conf.json` sont en `0.1.0` (garder les trois identiques, et mettre `Cargo.lock` à jour).
- [ ] Vérifier que `bundle.createUpdaterArtifacts: true` produit bien les artefacts + fichiers `.sig` sur Windows, macOS et Linux.
- [ ] Vérifier que `uploadUpdaterJson: true` publie/agrège correctement `latest.json` pour toutes les plateformes du matrix (Windows NSIS, macOS aarch64/x86_64, Linux AppImage/deb).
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

- [ ] `cargo fmt --manifest-path src-tauri/Cargo.toml`
- [ ] `CARGO_PROFILE_DEV_DEBUG=0 cargo test --manifest-path src-tauri/Cargo.toml -j 1` (61 tests OK, 4 smoke ignorés)
- [ ] `bun run lint`, `bun run typecheck`, `bun run build`
- [ ] `bun run fetch:ffmpeg` puis `bun run tauri build` sur au moins une plateforme.
- [ ] Vérifier que les sidecars `ffmpeg`/`ffprobe` sont bien embarqués et que l'application démarre sans chemins personnalisés.
- [ ] Vérifier le rendu front sur `/`, `/studio` et `/settings` (le serveur Astro de vérification a été arrêté).
- [ ] Tester manuellement les interfaces Studio (voix, storyboard, animations, sous-titres, soundtrack, rendu, QA) dans la WebView desktop et pas seulement dans le navigateur.
- [ ] Vérifier l'absence de régression CSP dans la WebView desktop (production et dev).

## 7. Sécurité et qualité restantes

- [ ] Lancer `cargo audit` (ou équivalent) sur `src-tauri/Cargo.lock` et traiter les vulnérabilités connues.
- [ ] Vérifier que `notification:*` et `updater:*` ne sont pas ajoutés aux capabilities sans nécessité (les commandes Rust validées suffisent).
- [ ] Ajouter une CI sur push/PR si souhaité (actuellement seul `.github/workflows/release.yml` existe, sur tags `v*`/dispatch).
- [ ] Exécuter les smoke tests réseau réels avec `STORY_CREATOR_API_KEY_FREELLMAPI` et `--ignored` dans un environnement autorisé.
- [ ] Vérifier les points connus laissés en l'état :
  - [ ] L'annulation d'un job de rendu n'interrompt pas un process ffmpeg déjà lancé (annulation coopérative).
  - [ ] La détection de filigrane QA s'appuie sur les marqueurs de revue visuelle, pas sur de la vision par ordinateur.
  - [ ] La résolution DNS est contrôlée avant requête mais reqwest résout à nouveau (risque résiduel de rebinding DNS).
- [ ] Mettre à jour `README.md`, `docs/ARCHITECTURE.md` et `docs/IPC.md` après tout changement de configuration, de commande ou de workflow.

## 8. Fonctionnalités de roadmap encore à couvrir

- [x] Phase 6 — UI de production (dashboard projets, assistant, storyboard/rendu, réglages complets).
- [ ] Qualité/CI, packaging multi-plateformes et documentation utilisateur finales (voir [docs/ROADMAP.md](docs/ROADMAP.md), phase 7).
- [ ] Vérifier les tâches Kaneo restantes (phase 7) et les passer à jour une fois le packaging/release validé.
