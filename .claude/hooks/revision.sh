#!/usr/bin/env bash
# Hook PreToolUse (Bash): en una rama spec/NN-slug no deja hacer push ni abrir un pull request
# si la spec no tiene su sección «Revisión adversarial» con contenido.
entrada=$(cat)
case "$entrada" in
  *"git push"*|*"gh pr create"*|*"pulls"*) ;;
  *) exit 0 ;;
esac
rama=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
case "$rama" in
  spec/*) ;;
  *) exit 0 ;;
esac
slug=${rama#spec/}
spec="docs/specs/$slug.md"
if [ ! -f "$spec" ]; then
  echo "Falta $spec. Escribe la spec antes de subir la rama." >&2
  exit 2
fi
if ! awk '/^## .*Revisión adversarial/{f=1;next} /^## /{f=0} f&&NF{n++} END{exit n<3}' "$spec"; then
  echo "La spec $spec no tiene la sección «Revisión adversarial» con contenido. Corre el agente revisor-adversarial y pega sus hallazgos." >&2
  exit 2
fi
exit 0
