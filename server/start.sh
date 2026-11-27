#!/bin/sh
# Sobe o servidor de sincronização ouvindo só no IP do Tailscale.
# Na primeira vez, cria um token e guarda em .token (ao lado deste arquivo).
DIR="$(cd "$(dirname "$0")" && pwd)"
TOKEN_FILE="$DIR/.token"
if [ ! -s "$TOKEN_FILE" ]; then
  openssl rand -hex 24 > "$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
  echo "Token novo criado: $(cat "$TOKEN_FILE")"
fi
TS="$(command -v tailscale || echo /Applications/Tailscale.app/Contents/MacOS/Tailscale)"
# Depois de ligar o Mac, o Tailscale pode levar alguns segundos para ter IP.
if [ -z "$HOST" ]; then
  for i in $(seq 1 60); do
    HOST="$("$TS" ip -4 2>/dev/null | head -1)"
    [ -n "$HOST" ] && break
    sleep 2
  done
fi
[ -n "$HOST" ] || { echo "Tailscale sem IP; tentando de novo depois."; exit 1; }
export HOST
export FOCUS_TOKEN="$(cat "$TOKEN_FILE")"
exec node "$DIR/server.mjs"
