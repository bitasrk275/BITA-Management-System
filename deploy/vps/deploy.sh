#!/usr/bin/env bash
# Builds the latest main branch into a new release folder, then switches the live app to it.
# Runs as the "bita" user, every 2 minutes from bita-deploy.timer; does nothing if already up to date.
# The live app keeps running while a new release builds; a failed build leaves it untouched.
set -euo pipefail

REPO="https://github.com/bitasrk275/BITA-Management-System.git"
BRANCH="${DEPLOY_BRANCH:-main}"
ROOT="/srv/bita"
RELEASES="$ROOT/releases"
CURRENT="$ROOT/current"
ENV_FILE="$ROOT/app.env"
LOCK="$ROOT/.deploy.lock"

exec 9>"$LOCK"
flock -n 9 || { echo "Another deploy is running."; exit 0; }

latest=$(git ls-remote "$REPO" "refs/heads/$BRANCH" | cut -f1)
[ -n "$latest" ] || { echo "Could not read $BRANCH from GitHub."; exit 1; }
live=""
[ -L "$CURRENT" ] && live=$(basename "$(readlink -f "$CURRENT")")
if [ "$live" = "$latest" ] && [ "${1:-}" != "--force" ]; then
  exit 0
fi

echo "$(date -Is) deploying $latest (live: ${live:-none})"
mkdir -p "$RELEASES"
dir="$RELEASES/$latest"
rm -rf "$dir"
git clone --quiet --depth 1 --branch "$BRANCH" "$REPO" "$dir"
cd "$dir"
[ "$(git rev-parse HEAD)" = "$latest" ] || { echo "Branch moved during clone; next run will retry."; rm -rf "$dir"; exit 0; }

# NEXT_PUBLIC_* values are baked in at build time, so the build reads the same settings file.
set -a; . "$ENV_FILE"; set +a
export NODE_OPTIONS="--max-old-space-size=2560"
npm ci --no-audit --no-fund --loglevel=error
npm run build

ln -sfn "$dir" "$ROOT/current.new"
mv -T "$ROOT/current.new" "$CURRENT"
sudo /bin/systemctl restart bita-app.service

# Keep the two newest releases (the live one and the one before, for a quick rollback).
ls -1dt "$RELEASES"/*/ | tail -n +3 | xargs -r rm -rf
echo "$(date -Is) live: $latest"
