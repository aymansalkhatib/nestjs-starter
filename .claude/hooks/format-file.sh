#!/usr/bin/env bash
# PostToolUse (Edit|Write): formats the file that was just written.
set -u

file="$(node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).tool_input?.file_path ?? ""')"

case "$file" in
  *.ts | *.mts | *.mjs | *.json | *.yml | *.yaml)
    cd "${CLAUDE_PROJECT_DIR:-.}" && [ -f "$file" ] &&
      node_modules/.bin/prettier --write --log-level silent "$file" ;;
esac
exit 0
