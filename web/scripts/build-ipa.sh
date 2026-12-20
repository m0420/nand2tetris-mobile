#!/bin/sh
# Baut ein unsigniertes .ipa (arm64) für echte iPhones.
# Signieren und Installieren macht die Nutzerin bzw. der Nutzer selbst,
# siehe docs/mobil/signieren.md. Aufruf: npm run ipa -w web
set -eu

WEB_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ROOT_DIR="$(cd "$WEB_DIR/.." && pwd)"
IOS_DIR="$WEB_DIR/build/ios"
ARCHIVE="$IOS_DIR/App.xcarchive"
BUNDLE_ID="${N2T_BUNDLE_ID:-local.nand2tetris.mobile}"
VERSION="$(node -p 'require(process.argv[1]).version' "$ROOT_DIR/package.json")"
IPA="$IOS_DIR/Nand2Tetris-$VERSION.ipa"

cd "$WEB_DIR"

# Web-Build nach web/build und in die iOS-Hülle kopieren.
npm run ios:sync

# Alte Ergebnisse entfernen, damit genau ein .ipa im Ordner liegt.
rm -rf "$ARCHIVE"
rm -f "$IOS_DIR"/*.ipa

# Bundle-ID und Version nur für diesen Build setzen, nicht im Projekt speichern.
# Ohne Signatur: die Nutzerin bzw. der Nutzer signiert das .ipa selbst.
xcodebuild archive \
  -project ios/App/App.xcodeproj \
  -scheme App \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  N2T_BUNDLE_ID="$BUNDLE_ID" \
  MARKETING_VERSION="$VERSION" \
  CURRENT_PROJECT_VERSION="$VERSION"

# Ein .ipa ist ein Zip mit Payload/App.app an oberster Ebene.
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
mkdir "$STAGE/Payload"
cp -R "$ARCHIVE/Products/Applications/App.app" "$STAGE/Payload/"
(cd "$STAGE" && zip -qr "$IPA" Payload)

echo "Fertig: $IPA ($(du -h "$IPA" | cut -f1))"
