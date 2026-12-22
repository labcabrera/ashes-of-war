#!/usr/bin/env bash
# Checks the messages of the commits that HEAD adds to a base commit. Without a known base, as in a
# new branch, checks all since the rule was adopted. Older commits are never checked.
set -euo pipefail

ADOPTED=e6b849664bcff22fd82cc4290cc131dd72be6b5c
base="${1:-}"

exclude=("^$ADOPTED")
if [[ -n "$base" ]] && git cat-file -e "$base^{commit}" 2>/dev/null; then
  exclude+=("^$base")
fi

failed=0
for commit in $(git rev-list --no-merges --reverse HEAD "${exclude[@]}"); do
  if ! git log -1 --format=%B "$commit" | node_modules/.bin/commitlint; then
    echo "Invalid message in $(git log -1 --format='%h "%s"' "$commit")" >&2
    failed=1
  fi
done
exit "$failed"
