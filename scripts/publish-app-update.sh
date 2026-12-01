#!/usr/bin/env bash
# Publishes the technician app's current code as an over-the-air update.
# Phones running an APK with the same runtimeVersion download it the next time the app opens.
#
#   bash scripts/publish-app-update.sh
#
# Needs SSH access to the VPS (key ~/.ssh/bita_vps). A change that needs a new APK
# (new native module, permission or icon) must bump "runtimeVersion" in apps/technician/app.json
# and ship a new APK instead.
set -euo pipefail

VPS="${BITA_VPS:-root@189.72.188.47}"
KEY="${BITA_VPS_KEY:-$HOME/.ssh/bita_vps}"
REMOTE_DIR="/srv/bita/app-updates"

cd "$(dirname "$0")/../apps/technician"
runtime=$(node -p "require('./app.json').expo.runtimeVersion")
id="$(date -u +%Y%m%d%H%M%S)-$(git rev-parse --short HEAD)"
out="dist-update"

echo "Building update $id for runtime $runtime"
rm -rf "$out"
EXPO_PUBLIC_API_URL="${EXPO_PUBLIC_API_URL:-https://bitandt.tech}" npx expo export --platform android --output-dir "$out"
npx expo config --type public --json > "$out/expoConfig.json"

echo "Uploading to $VPS"
ssh -i "$KEY" "$VPS" "mkdir -p '$REMOTE_DIR/$runtime/.incoming-$id'"
scp -i "$KEY" -r -q "$out"/. "$VPS:$REMOTE_DIR/$runtime/.incoming-$id/"
# Move into place only once fully uploaded, so a phone never sees a half-copied update.
ssh -i "$KEY" "$VPS" "mv '$REMOTE_DIR/$runtime/.incoming-$id' '$REMOTE_DIR/$runtime/$id' && chown -R bita:bita '$REMOTE_DIR' && ls -1 '$REMOTE_DIR/$runtime' | tail -3"
rm -rf "$out"
echo "Published $id. Phones get it the next time the app opens."
