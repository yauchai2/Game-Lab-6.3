#!/bin/bash
# Serve this candidate without taking over another worktree's Studio or notes.
set -eu
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export FARBOUND_STUDIO_PORT="${FARBOUND_STUDIO_PORT:-8119}"
export FARBOUND_STUDIO_HOME="${FARBOUND_STUDIO_HOME:-$HOME/Library/Application Support/FARBOUND/Studio-Preview}"
if ! command -v node >/dev/null || [ ! -d citadel/node_modules/playwright ]; then
  echo '請先安裝 Node 20 或以上、Google Chrome 和 citadel 的專案依賴。'
  exit 1
fi
if [ "${1:-}" = "--serve" ]; then
  exec node studio/server.cjs
fi
if [ "$#" -gt 0 ]; then
  exec node studio/inbox.cjs "$@"
fi
exec node studio/server.cjs --open
