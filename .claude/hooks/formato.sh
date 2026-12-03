#!/usr/bin/env bash
# Hook PostToolUse (Edit|Write): da formato con Prettier al archivo que se acaba de editar.
entrada=$(cat)
archivo=$(printf '%s' "$entrada" | sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
[ -z "$archivo" ] && exit 0
case "$archivo" in
  *.ts|*.tsx|*.css|*.json) ;;
  *) exit 0 ;;
esac
[ -x node_modules/.bin/prettier ] || exit 0
node_modules/.bin/prettier --write "$archivo" > /dev/null 2>&1 || true
exit 0
