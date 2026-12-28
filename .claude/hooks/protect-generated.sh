#!/usr/bin/env bash
# PreToolUse (Edit|Write): refuses edits to generated files and says how to change them.
# Exit 2 blocks the call and shows stderr to Claude.
set -u

file="$(node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).tool_input?.file_path ?? ""')"

case "$file" in
  */src/infrastructure/i18n/translation-keys.ts)
    echo "Blocked: this file is generated. Edit translations/{ar,en}/*.json, then run 'npm run i18n:sync'." >&2
    exit 2 ;;
  "${CLAUDE_PROJECT_DIR:-.}"/postman/*.json)
    echo "Blocked: this file is generated. Edit src/modules/<module>/postman/, then run 'npm run postman:sync'." >&2
    exit 2 ;;
  */package-lock.json)
    echo "Blocked: npm writes this file. Use 'npm install <package>'." >&2
    exit 2 ;;
esac
exit 0
