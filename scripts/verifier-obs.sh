#!/bin/bash
# Contrôle en lecture seule de ce dont le rejeu de mort a besoin côté OBS.
# Une ligne par point, OK ou KO. N'affiche jamais le mot de passe d'obs-websocket.
CONFIG="$HOME/Library/Application Support/obs-studio/plugin_config/obs-websocket/config.json"

ligne () { printf '%s  %s\n' "$1" "$2"; }
verdict () { if "${@:2}" >/dev/null 2>&1; then ligne OK "$1"; else ligne KO "$1"; fi; }

serveur_actif () {
  [ -f "$CONFIG" ] && grep -Eq '"server_enabled"[[:space:]]*:[[:space:]]*true' "$CONFIG"
}

verdict "OBS installé (/Applications/OBS.app)" test -d /Applications/OBS.app
verdict "OBS lancé" pgrep -x OBS
verdict "port 4455 à l'écoute" lsof -nP -iTCP:4455 -sTCP:LISTEN
verdict "config obs-websocket présente, serveur actif" serveur_actif

echo
echo "Non vérifiable ici : l'autorisation macOS « Enregistrement de l'écran » ne se lit pas sans accès complet au disque."
echo "Geste à faire : Réglages Système, Confidentialité et sécurité, Enregistrement de l'écran et de l'audio,"
echo "activer OBS, puis relancer OBS."
