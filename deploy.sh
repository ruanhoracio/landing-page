#!/bin/zsh
# Publica o site na Cloudflare.
# Copia só os arquivos do site para uma pasta limpa no disco interno: o SSD é ExFAT
# e o macOS cria arquivos ._* ao lado de tudo, que não podem ir para o ar.
set -e
cd "${0:A:h}"
DIST="${TMPDIR:-/tmp}/ruan-horacio-dist"
rm -rf "$DIST" && mkdir -p "$DIST"
cp index.html favicon.svg logo.svg "$DIST/"
cp -R posters videos "$DIST/"
find "$DIST" \( -name '._*' -o -name '.DS_Store' \) -delete
npx --yes wrangler@latest deploy --assets "$DIST" "$@"
