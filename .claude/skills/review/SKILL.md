---
name: review
description: Reviews the current changes against the rules of this NestJS starter (layers, API contract, database, security, translations, tests) and reports prioritized findings with file, line and fix. Use before a commit, after a feature, or when asked for a review.
argument-hint: "[path or git range; default: uncommitted changes]"
context: fork
agent: code-reviewer
---

Review: $ARGUMENTS
Without a target, review every uncommitted change (`git status --short`, `git diff HEAD` and the
untracked files).

1. Run `npm run check`. Its failures are the first findings.
2. Read `CLAUDE.md` and the files of `.claude/rules/` that cover the changed paths. Read every changed
   file in full, not only the diff.
3. Go through the checklist in your instructions. Report real problems only, each with a fix.
