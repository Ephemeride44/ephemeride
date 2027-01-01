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

gone() {
  for _ in $(seq 10); do
    if ! texts | grep -qE "$1"; then return 0; fi
    sleep 1
  done
  echo "Texte encore à l'écran : $1" >&2
  return 1
}

# Centre de l'élément qui porte ce libellé, sous la forme « x y ».
center() {
  texts | tr '>' '\n' | grep -E "(content-desc|text)=\"$1\"" | head -1 |
    sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/' |
    awk '{ print int(($1 + $3) / 2), int(($2 + $4) / 2) }'
}

# Ouvre les filtres puis fait glisser vers le bas l'élément donné.
drag_closes_filters() {
  # shellcheck disable=SC2046
  adb shell input tap $(center Filtres)
  wait_for 'Voir les événements'
  sleep 1
  read -r x y <<<"$(center "$1")"
  adb shell input swipe "$x" "$y" "$x" $((y + 700)) 250
  gone 'Voir les événements'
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

# Tiroir : se ferme en le tirant par la poignée, ou par son contenu.
drag_closes_filters 'Fermer le tiroir'
drag_closes_filters 'Département'
echo "Les tiroirs se ferment au geste."

# Retour vers le haut, après avoir fait défiler.
for _ in 1 2 3; do adb shell input swipe 500 1600 500 500 200; done
wait_for 'content-desc="Retour vers le haut"'
adb exec-out screencap -p >"$out/defilement.png"
# shellcheck disable=SC2046
adb shell input tap $(center 'Retour vers le haut')
gone 'content-desc="Retour vers le haut"'
echo "Le retour vers le haut fonctionne."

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
