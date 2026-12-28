#!/usr/bin/env bash
# Stop: when code changed, runs the type checker and ESLint before Claude ends its turn.
# On problems it exits with 2, and Claude gets the report and keeps working. It runs once
# per stop (stop_hook_active), so it can never loop.
set -u

if node -e 'process.exit(JSON.parse(require("fs").readFileSync(0, "utf8")).stop_hook_active ? 0 : 1)'; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
[ -d node_modules ] || exit 0
[ -n "$(git status --porcelain -- src test tools 2>/dev/null)" ] || exit 0

report=""
if ! out="$(npm run --silent typecheck 2>&1)"; then
  report+=$'Types:\n'"$(printf '%s\n' "$out" | head -n 40)"$'\n\n'
fi
if ! out="$(npm run --silent lint 2>&1)"; then
  report+=$'ESLint:\n'"$(printf '%s\n' "$out" | head -n 40)"$'\n'
fi
[ -z "$report" ] && exit 0

{
  echo "Fix these before finishing (rules: CLAUDE.md and .claude/rules/; 'npm run check' confirms)."
  echo "If a fix needs something only the user knows, say so and stop."
  echo
  printf '%s' "$report"
} >&2
exit 2
