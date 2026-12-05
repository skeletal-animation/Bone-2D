#!/usr/bin/env bash
# Manual upstream sync helper for the Bone-2D fork.
#
# Usage:
#   scripts/upstream-sync.sh          # fetch + report how far behind we are
#   scripts/upstream-sync.sh --merge  # fetch + fast-forward merge upstream/main
#
# Safety:
# - Uses --ff-only: the fork's main must stay a superset of upstream history.
#   If it is not (we committed directly on main), the merge is refused and
#   the workflow should be: rebase our commits on upstream/main, or better,
#   send generic fixes upstream first and keep this repo a pure mirror.
# - Never force-pushes.

set -euo pipefail
cd "$(dirname "$0")/.."

if ! git remote get-url upstream >/dev/null 2>&1; then
  echo "missing upstream remote; adding it"
  git remote add upstream git@github.com:iamgatz/Bone-2D.git
fi

echo "== fetching upstream =="
git fetch upstream main

behind=$(git rev-list --count HEAD..upstream/main)
ahead=$(git rev-list --count upstream/main..HEAD)

echo "== status =="
echo "behind upstream: $behind commit(s)"
echo "ahead of upstream: $ahead commit(s)"

if [ "$behind" -eq 0 ]; then
  echo "already up to date"
  exit 0
fi

echo "== upstream commits we are missing =="
git log --oneline HEAD..upstream/main

if [ "${1:-}" = "--merge" ]; then
  echo "== fast-forward merging upstream/main =="
  git merge --ff-only upstream/main
  echo "done; remember to push: git push origin main"
else
  echo "run 'scripts/upstream-sync.sh --merge' to fast-forward, or"
  echo "use the GitHub Action (Actions -> Sync with upstream -> Run workflow)"
fi
