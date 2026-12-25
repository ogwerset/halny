#!/bin/sh
# Buduje gre i kladzie ja w aplikacji. Wola go Xcode przy kazdym budowaniu, mozna tez recznie: mac/gra.sh katalog
set -e
cd "$(dirname "$0")/.."
cel="${1:-$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/gra}"
[ "$cel" != "//gra" ] || { echo "error: Podaj katalog: mac/gra.sh katalog"; exit 1; }

# Xcode nie widzi ustawien terminala, wiec szukamy Node tam, gdzie zwykle siedzi
for d in "$HOME"/.nvm/versions/node/*/bin "$HOME/.volta/bin" "$HOME/.local/share/fnm/aliases/default/bin" /usr/local/bin /opt/homebrew/bin; do
  [ -x "$d/npm" ] && PATH="$d:$PATH"
done
export PATH

if command -v npm >/dev/null 2>&1; then
  [ -d node_modules ] || npm ci --no-audit --no-fund
  npm run -s build
elif [ -f dist/index.html ]; then
  echo "warning: Nie widze Node, biore gre zbudowana wczesniej (dist)"
else
  echo "error: Brak Node. Zainstaluj go z https://nodejs.org albo wpisz w Terminalu: brew install node"
  exit 1
fi

mkdir -p "$cel"
rsync -a --delete dist/ "$cel/"
