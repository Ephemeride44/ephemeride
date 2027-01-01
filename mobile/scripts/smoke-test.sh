#!/usr/bin/env bash
# Installe l'APK sur l'émulateur, ouvre l'app et vérifie que l'agenda s'affiche.
#
#   scripts/smoke-test.sh <app.apk> <dossier des captures>
set -euo pipefail

apk=$1
out=$2
package=link.ephemeride.app
mkdir -p "$out"

texts() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/ui.xml 2>/dev/null || true
}

wait_for() {
  for _ in $(seq 30); do
    if texts | grep -qE "$1"; then return 0; fi
    sleep 3
  done
  echo "Texte introuvable à l'écran : $1" >&2
  return 1
}

finish() {
  status=$?
  adb exec-out screencap -p >"$out/fin.png" || true
  adb logcat -d >"$out/logcat.txt" || true
  grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Exception)" -A 15 "$out/logcat.txt" || true
  exit "$status"
}
trap finish EXIT

adb install "$apk"
adb logcat -c
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1 >/dev/null

# L'agenda est chargé depuis la vraie base : au moins une ligne d'événement.
wait_for 'Dernière mise à jour'
sleep 5
adb exec-out screencap -p >"$out/agenda.png"

adb shell am start -a android.intent.action.VIEW -d "ephemeride://proposer" "$package" >/dev/null
wait_for 'Proposer un événement'
sleep 2
adb exec-out screencap -p >"$out/proposer.png"

adb shell am start -a android.intent.action.VIEW -d "ephemeride://connexion" "$package" >/dev/null
wait_for 'Mot de passe oublié'
sleep 2
adb exec-out screencap -p >"$out/connexion.png"

adb shell pidof "$package" >/dev/null
echo "L'app s'ouvre et affiche l'agenda."
