#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || [ ! -d citadel/node_modules/playwright ]; then
  echo '請確認已安裝 Node 20 或以上、Google Chrome 和 citadel 的專案依賴。'
  exit 1
fi
exec node studio/server.cjs --open
