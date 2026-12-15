#!/usr/bin/env bash
set -euo pipefail

# Configure l'environnement GitHub "release" avec approbation obligatoire du propriétaire
# et des déploiements limités aux branches protégées (master).

cd "$(dirname "$0")/.."
REPO="${GITHUB_REPO:-STIFLEUR390/story-creator}"
command -v gh >/dev/null 2>&1 || { echo "gh est requis." >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "gh n'est pas authentifié (lancer gh auth login)." >&2; exit 1; }

USER_ID="$(gh api user --jq .id)"
TMP_JSON="$(mktemp)"
trap 'rm -f "$TMP_JSON"' EXIT
cat > "$TMP_JSON" <<JSON
{
  "reviewers": [{"type": "User", "id": ${USER_ID}}],
  "deployment_branch_policy": {
    "protected_branches": true,
    "custom_branch_policies": false
  }
}
JSON
gh api -X PUT "repos/${REPO}/environments/release" --input "$TMP_JSON" >/dev/null
echo "Environnement 'release' protégé sur ${REPO} (approbation requise pour le compte id ${USER_ID})."
gh api "repos/${REPO}/environments/release" --jq '{name, protection_rules}'
