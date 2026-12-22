#!/usr/bin/env bash
# Shows the version and the notes that merging the current commit into master would create. It works
# on a temporary clone, so nothing is published and this repository does not change.
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
git -C "$root" fetch --quiet --tags origin master ||
  echo "GitHub could not be reached: using the last known state of master." >&2

clone="$(mktemp -d)"
trap 'rm -rf "$clone"' EXIT
head="$(git -C "$root" rev-parse HEAD)"
master="$(git -C "$root" rev-parse refs/remotes/origin/master)"

git clone --quiet --no-checkout "$root" "$clone"
cd "$clone"
git fetch --quiet origin "$master"
git checkout --quiet -B master "$master"
git -c user.name=preview -c user.email=preview@localhost merge --quiet --no-ff -m "Merge develop" "$head"
ln -s "$root/node_modules" node_modules
cp "$root/release.config.js" .

RELEASE_PREVIEW=1 node_modules/.bin/semantic-release --dry-run --no-ci --repository-url "file://$clone" |
  { grep -v "Analyzing commit\|The commit should\|plugin \"" || true; }
