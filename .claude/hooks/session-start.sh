#!/bin/sh
# Zeigt beim Start den Abschnitt "Start" aus AGENTS.md und den Git-Stand.
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
echo "=== Pflicht vor der ersten Handlung (aus AGENTS.md) ==="
sed -n '/^## Start/,/^## Ordner/p' AGENTS.md | sed '$d'
echo "=== Git-Stand ==="
git status -sb 2>/dev/null | head -5
