#!/bin/sh
# Jedno polecenie zamiast klikania w Xcode: buduje Halny.app i ja otwiera. Bez Xcode wystarcza narzedzia wiersza polecen (xcode-select --install).
set -e
cd "$(dirname "$0")"

# Xcode bywa zainstalowany, ale nie wybrany: wtedy bierzemy go sami, bez sudo
xcode() {
  [ -z "$BEZ_XCODE" ] || return 1
  xcodebuild -version > /dev/null 2>&1 && return 0
  for x in /Applications/Xcode*.app "$HOME"/Applications/Xcode*.app; do
    [ -d "$x/Contents/Developer" ] && DEVELOPER_DIR="$x/Contents/Developer" xcodebuild -version > /dev/null 2>&1 && { export DEVELOPER_DIR="$x/Contents/Developer"; return 0; }
  done
  return 1
}

# To samo, co robi Xcode, zlozone recznie: program, opis, ikona, gra i podpis lokalny
recznie() {
  app=build/reczne/Halny.app; w="$app/Contents"; ikony=Halny/Assets.xcassets/AppIcon.appiconset
  z_projektu() { sed -n "s/.*$1 = \(.*\);/\1/p" Halny.xcodeproj/project.pbxproj | head -n 1; }
  system=$(z_projektu MACOSX_DEPLOYMENT_TARGET)
  rm -rf build/reczne; mkdir -p "$w/MacOS" "$w/Resources" build/reczne/AppIcon.iconset
  xcrun swiftc -O -wmo -swift-version 5 -module-name Halny -target "$(uname -m)-apple-macosx$system" -o "$w/MacOS/Halny" Halny/*.swift
  sed -e 's/$(EXECUTABLE_NAME)/Halny/' -e 's/$(PRODUCT_NAME)/Halny/' -e "s/\$(PRODUCT_BUNDLE_IDENTIFIER)/$(z_projektu PRODUCT_BUNDLE_IDENTIFIER)/" \
    -e "s/\$(MARKETING_VERSION)/$(z_projektu MARKETING_VERSION)/" -e "s/\$(CURRENT_PROJECT_VERSION)/$(z_projektu CURRENT_PROJECT_VERSION)/" -e "s/\$(MACOSX_DEPLOYMENT_TARGET)/$system/" Halny/Info.plist > "$w/Info.plist"
  for n in 16 32 128 256 512; do
    cp "$ikony/ikona-$n.png" "build/reczne/AppIcon.iconset/icon_${n}x$n.png"; cp "$ikony/ikona-$((n * 2)).png" "build/reczne/AppIcon.iconset/icon_${n}x$n@2x.png"
  done
  iconutil -c icns -o "$w/Resources/AppIcon.icns" build/reczne/AppIcon.iconset
  ./gra.sh "$PWD/$w/Resources/gra"
  codesign --force --sign - "$app"
}

if xcode; then
  echo "Buduje w Xcode"
  xcodebuild -project Halny.xcodeproj -scheme Halny -configuration Release -derivedDataPath build -quiet build
  app=build/Build/Products/Release/Halny.app
elif xcrun --find swiftc > /dev/null 2>&1; then
  echo "Nie widze Xcode, buduje samym kompilatorem Swift"
  recznie
else
  echo "Brak kompilatora. Wpisz: xcode-select --install, poczekaj na koniec instalacji i odpal to jeszcze raz."
  exit 1
fi
rm -rf Halny.app
cp -R "$app" Halny.app
echo "Gotowe: $(pwd)/Halny.app (przeciagnij do Aplikacji)"
[ -n "$CI" ] || open Halny.app
