#!/bin/zsh
# variant.sh <worktree-name> <variant-file> <bots> <games> [first-seed]
w=/Users/johntyler/AA1942/.claude/worktrees/$1; v=$2; n=${4:-300}; fs=${5:-1}
cd $w && BALANCE_DB=/Users/johntyler/AA1942/data/balance/balance.db node packages/balance/cli.mjs run --games $n --research --workers 5 --first-seed $fs --bots $3 --variant $v --label "048: $1@$(git rev-parse --short HEAD) $(basename $v .json) $3" | grep -E "Axis" | head -3
