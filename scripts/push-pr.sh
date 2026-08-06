#!/usr/bin/env bash
set -e

TITLE="${1:-"chore: automated update"}"
BODY="${2:-"Automated PR from Claude Code."}"

BRANCH="claude/$(echo "$TITLE" | sed 's/[^a-zA-Z0-9]/-/g' | tr '[:upper:]' '[:lower:]' | cut -c1-60)-$(date +%s)"

git checkout -b "$BRANCH"
git add -A
git commit -m "$TITLE"
git push origin "$BRANCH"

gh pr create \
  --title "$TITLE" \
  --body "$BODY" \
  --base main \
  --head "$BRANCH"

gh pr merge --auto --squash

echo "PR opened and set to auto-merge when CI passes"
