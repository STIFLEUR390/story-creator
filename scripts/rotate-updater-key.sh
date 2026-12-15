#!/usr/bin/env bash
set -euo pipefail

# Rotation interactive de la clé de signature des mises à jour Tauri.
# Prérequis : bunx tauri, gh authentifié (admin du dépôt), python3.
# Ne jamais committer la clé privée ni le mot de passe.

cd "$(dirname "$0")/.."
REPO="${GITHUB_REPO:-STIFLEUR390/story-creator}"
KEY_DIR="${HOME}/.tauri"
KEY_PATH="${KEY_DIR}/story-creator.key"
PUB_PATH="${KEY_DIR}/story-creator.key.pub"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

for cmd in bunx gh python3; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Outil manquant: $cmd" >&2; exit 1; }
done
gh auth status >/dev/null 2>&1 || { echo "gh n'est pas authentifié (lancer gh auth login)." >&2; exit 1; }

read -rsp "Nouveau mot de passe de la clé (min. 12 caractères) : " PASSWORD; echo
read -rsp "Confirmer le mot de passe : " PASSWORD2; echo
[ "$PASSWORD" = "$PASSWORD2" ] || { echo "Les mots de passe diffèrent." >&2; exit 1; }
[ "${#PASSWORD}" -ge 12 ] || { echo "Mot de passe trop court (min. 12 caractères)." >&2; exit 1; }

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
if [ -f "$KEY_PATH" ]; then
  cp "$KEY_PATH" "${KEY_PATH}.bak-${TIMESTAMP}"
  chmod 600 "${KEY_PATH}.bak-${TIMESTAMP}"
  echo "Ancienne clé sauvegardée localement : ${KEY_PATH}.bak-${TIMESTAMP}"
fi

NEW_KEY="${TMP_DIR}/story-creator.key"
bunx tauri signer generate -w "$NEW_KEY" -p "$PASSWORD" --ci --force >/dev/null
[ -f "${NEW_KEY}.pub" ] || { echo "Échec: clé publique non générée." >&2; exit 1; }
NEW_PUB="$(tr -d '\n' < "${NEW_KEY}.pub")"

mkdir -p "$KEY_DIR"
chmod 700 "$KEY_DIR"
cp "$NEW_KEY" "$KEY_PATH"
cp "${NEW_KEY}.pub" "$PUB_PATH"
chmod 600 "$KEY_PATH"
chmod 644 "$PUB_PATH"

python3 - "$NEW_PUB" <<'PY'
import json, sys
from pathlib import Path
config_path = Path("src-tauri/tauri.conf.json")
config = json.loads(config_path.read_text())
config.setdefault("plugins", {}).setdefault("updater", {})["pubkey"] = sys.argv[1]
config_path.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n")
PY
echo "Pubkey mise à jour dans src-tauri/tauri.conf.json."

gh secret set TAURI_SIGNING_PRIVATE_KEY --repo "$REPO" < "$KEY_PATH"
printf '%s' "$PASSWORD" | gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD --repo "$REPO"
echo "Secrets GitHub mis à jour sur $REPO."

echo
echo "À faire maintenant :"
echo "  1. Vérifier git diff (uniquement la pubkey dans tauri.conf.json), puis commit + push sur master."
echo "  2. Optionnel : bash scripts/protect-release-environment.sh (approbation requise sur l'environnement release)."
echo "  3. Tester : gh workflow run release.yml --repo $REPO, attendre le draft, vérifier les fichiers .sig et latest.json."
echo "  4. Mettre à jour la sauvegarde hors ligne (dépôt privé STIFLEUR390/tauri-keys) avec la nouvelle clé et le mot de passe."
echo "  5. Vérifier qu'une signature produite avec l'ancienne clé est refusée par la nouvelle pubkey (release de test)."
