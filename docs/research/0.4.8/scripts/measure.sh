#!/bin/zsh
# measure.sh <name> <commit-ish> <bots> [games] [extra args...]   -> run in a worktree = commit + harness merged
name=$1; c=$2; bots=$3; n=${4:-300}; shift 4 2>/dev/null
R=/Users/johntyler/AA1942; w=$R/.claude/worktrees/048-m-$name
cd $R
if [ ! -d $w ]; then git worktree add -q -B measure/048-$name $w $c || exit 1; fi
cd $w
git merge -q --no-edit $c >/dev/null 2>&1
git merge -q --no-edit balance/048-harness >/dev/null 2>&1 || { echo "MERGE CONFLICT"; exit 1; }
[ -d node_modules ] || CI=true pnpm install --frozen-lockfile --offline >/dev/null 2>&1
sha=$(git rev-parse --short $c)
BALANCE_DB=$R/data/balance/balance.db node packages/balance/cli.mjs run --games $n --research --workers 5 --first-seed ${FS:-1} --bots $bots --label "048: $name@$sha $bots" "$@" | grep -E "Axis|run " | head -5
