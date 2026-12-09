#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js bulunamadi / Node.js not found: https://nodejs.org"
  exit 1
fi

if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=12)?0:1)'; then
  echo "Node.js 20.12+ gerekli / Node.js 20.12+ is required (found $(node -v))"
  exit 1
fi

if [ ! -d node_modules ] || [ ! -d client/node_modules ]; then
  npm run setup
fi

if [ ! -f .env ]; then
  npm run init-env
fi

ENV_PORT=""
if [ -f .env ]; then
  ENV_PORT="$(grep -E '^[[:space:]]*PORT=' .env | tail -n 1 | cut -d= -f2- | tr -d "\r\"' ")"
fi
PORT="${PORT:-${ENV_PORT:-3000}}"
URL="http://localhost:${PORT}"

launch_default_browser() {
  case "$(uname -s)" in
    Darwin)
      open "$URL"
      ;;
    *)
      if command -v xdg-open >/dev/null 2>&1; then
        xdg-open "$URL" >/dev/null 2>&1 &
      elif command -v wslview >/dev/null 2>&1; then
        wslview "$URL" >/dev/null 2>&1 &
      elif command -v sensible-browser >/dev/null 2>&1; then
        sensible-browser "$URL" >/dev/null 2>&1 &
      else
        echo "Tarayicida ac / Open in your browser: $URL"
      fi
      ;;
  esac
}

open_browser() {
  for _ in $(seq 1 120); do
    if curl -s -o /dev/null "http://127.0.0.1:${PORT}/api/problems"; then
      launch_default_browser
      return
    fi
    sleep 1
  done
  echo "Sunucu 2 dakikada acilmadi / Server did not start within 2 minutes: $URL"
}

open_browser &

echo "Kapatmak icin Ctrl+C / Press Ctrl+C to stop (a backup is taken on shutdown)."
exec npm start
