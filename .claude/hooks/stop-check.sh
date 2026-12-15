#!/bin/sh
# Hält Claude am Ende zurück, solange Arbeit nicht committet oder nicht gepusht ist.
input=$(cat)
case "$input" in *'"stop_hook_active":true'*|*'"stop_hook_active": true'*) exit 0;; esac
cd "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null || exit 0
branch=$(git rev-parse --abbrev-ref HEAD)
if [ -n "$(git status --porcelain)" ]; then
  reason="Ungespeicherte Änderungen auf $branch. Committen und pushen: git add -A && git commit -m '…' && git push"
elif [ "$(git rev-list --count '@{u}..HEAD' 2>/dev/null || echo 1)" != "0" ]; then
  reason="Commits auf $branch sind nicht gepusht: git push -u origin $branch"
else
  exit 0
fi
printf '{"decision":"block","reason":"%s Danach PR nach develop mit Übergabebericht und Board-Status prüfen."}\n' "$reason"
