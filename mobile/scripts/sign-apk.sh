#!/usr/bin/env bash
# Prépare l'APK à distribuer : retire l'architecture de l'émulateur, aligne, signe.
#
#   scripts/sign-apk.sh <entrée.apk> <sortie.apk>
#
# Signe avec la clé de publication si ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD,
# ANDROID_KEY_ALIAS et ANDROID_KEY_PASSWORD sont fournis, sinon avec la clé de test d'Expo.
# Android refuse de mettre à jour une app signée avec une autre clé.
set -euo pipefail

input=$1
output=$2
tools=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 | sort -V | tail -1)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cp "$input" "$work/app.apk"
zip --quiet --delete "$work/app.apk" 'lib/x86_64/*'
"$tools/zipalign" -P 16 4 "$work/app.apk" "$work/aligned.apk"

if [ -n "${ANDROID_KEYSTORE_BASE64:-}" ]; then
  echo "Signature : clé de publication"
  base64 --decode <<<"$ANDROID_KEYSTORE_BASE64" >"$work/keystore"
else
  echo "Signature : clé de test"
  cp "$(dirname "$0")/../android/app/debug.keystore" "$work/keystore"
  ANDROID_KEYSTORE_PASSWORD=android ANDROID_KEY_ALIAS=androiddebugkey ANDROID_KEY_PASSWORD=android
fi
export ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_PASSWORD

mkdir -p "$(dirname "$output")"
"$tools/apksigner" sign --ks "$work/keystore" --ks-key-alias "$ANDROID_KEY_ALIAS" \
  --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD \
  --out "$output" "$work/aligned.apk"
"$tools/apksigner" verify --print-certs "$output"
rm -f "$output.idsig"
ls -lh "$output"
