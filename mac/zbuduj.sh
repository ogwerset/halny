#!/bin/sh
# Jedno polecenie zamiast klikania w Xcode: buduje Halny.app i ja otwiera.
set -e
cd "$(dirname "$0")"
xcodebuild -project Halny.xcodeproj -scheme Halny -configuration Release -derivedDataPath build -quiet build
rm -rf Halny.app
cp -R build/Build/Products/Release/Halny.app Halny.app
echo "Gotowe: $(pwd)/Halny.app (przeciagnij do Aplikacji)"
[ -n "$CI" ] || open Halny.app
