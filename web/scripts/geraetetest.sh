#!/bin/sh
# Baut die App, signiert sie mit "Apple Development", installiert sie auf einem
# iPhone 15 und fährt die XCUITests. Aufruf: npm run geraet -w web
# Testauswahl geht an xcodebuild, z. B. -only-testing:AppUITests/RauchTest
#
# Exit: 0 grün, 1 Test oder Build rot, 2 Gerät nicht bereit (nicht wiederholen).
set -eu

WEB_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ROOT_DIR="$(cd "$WEB_DIR/.." && pwd)"

nicht_bereit() {
  echo "Gerät nicht bereit: $1" >&2
  exit 2
}

# Nur die Testauswahl durchlassen: Eine Build-Einstellung auf der Kommandozeile
# könnte sonst Bundle-ID oder Signatur ersetzen.
anzahl_folgt=
for arg in "$@"; do
  case "${anzahl_folgt:+anzahl:}$arg" in
    anzahl:*[!0-9]* | anzahl:) ;;
    anzahl:*) anzahl_folgt= && continue ;;
    -only-testing:* | -skip-testing:* | -run-tests-until-failure) continue ;;
    -test-iterations) anzahl_folgt=1 && continue ;;
  esac
  echo "Argument nicht erlaubt: $arg" >&2
  exit 1
done

# Ein Gerät, ein Lauf. Der Kernel gibt die Sperre auch nach einem Absturz frei.
if [ -z "${N2T_GESPERRT:-}" ]; then
  rc=0
  N2T_GESPERRT=1 lockf -k -t 0 /tmp/n2t-geraet.lock sh "$0" "$@" || rc=$?
  [ "$rc" -ne 75 ] || nicht_bereit "Ein anderer Lauf benutzt das Gerät."
  exit "$rc"
fi

# Fest verdrahtet: Nur diese App darf ihre Daten zurücksetzen.
BUNDLE_ID=local.nand2tetris.mobile.uitest
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

xcrun devicectl list devices --json-output "$TMP/geraete.json" >/dev/null 2>&1 ||
  nicht_bereit "devicectl liefert keine Geräteliste."
UDID="$(node -e '
  const list = require(process.argv[1]).result.devices;
  const wanted = process.env.N2T_DEVICE;
  const hit = list.map((d) => d.hardwareProperties ?? {}).find((h) =>
    h.reality === "physical" && (wanted ? h.udid === wanted : h.productType === "iPhone15,4"));
  process.stdout.write(hit?.udid ?? "");
' "$TMP/geraete.json")"
[ -n "$UDID" ] || nicht_bereit "Kein passendes iPhone 15 gekoppelt${N2T_DEVICE:+ (N2T_DEVICE=$N2T_DEVICE)}."

xcrun devicectl device info lockState --device "$UDID" --timeout 30 \
  --json-output "$TMP/sperre.json" >/dev/null 2>&1 ||
  nicht_bereit "iPhone nicht erreichbar."
[ "$(node -p 'require(process.argv[1]).result.passcodeRequired' "$TMP/sperre.json")" = "false" ] ||
  nicht_bereit "iPhone ist gesperrt. Entsperren und Auto-Sperre auf „Nie“ stellen."

# Team-ID aus dem Entwicklungszertifikat; sie gehört nicht ins Repo.
TEAM="${N2T_TEAM_ID:-$(security find-certificate -a -c "Apple Development" -p 2>/dev/null | node -e '
  const { X509Certificate } = require("node:crypto");
  const pems = require("node:fs").readFileSync(0, "utf8")
    .match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) ?? [];
  const teams = new Set(pems.map((pem) => new X509Certificate(pem))
    .filter((cert) => new Date(cert.validTo) > new Date())
    .map((cert) => cert.subject.match(/^OU=(.+)$/m)?.[1])
    .filter(Boolean));
  if (teams.size === 1) process.stdout.write([...teams][0]);
')}"
[ -n "$TEAM" ] || nicht_bereit "Kein eindeutiges „Apple Development“-Zertifikat. N2T_TEAM_ID setzen."

# Bibliotheken mitbauen, sonst testet die App nach einem Merge alten Code.
cd "$ROOT_DIR"
# Ein Build-Fehler ist rot (1); tsc selbst endet mit 2.
{
  npm run precheck:types &&
    npm run postbuild -w components &&
    N2T_BUNDLE_ID="$BUNDLE_ID" npm run ios:sync -w web
} || {
  echo "Rot: Der Build ist gescheitert." >&2
  exit 1
}

# Der nächste Web-Build leert web/build und damit auch die alten Ergebnisse.
cd "$WEB_DIR"
OUT="$WEB_DIR/build/geraet/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"

echo "Teste auf dem Gerät, Log: $OUT/xcodebuild.log"
rc=0
xcodebuild test \
  -project ios/App/App.xcodeproj \
  -scheme App \
  -configuration Debug \
  -destination "platform=iOS,id=$UDID" \
  -derivedDataPath ios/App/build/geraet \
  -resultBundlePath "$OUT/ergebnis.xcresult" \
  -allowProvisioningUpdates \
  DEVELOPMENT_TEAM="$TEAM" \
  CODE_SIGN_STYLE=Automatic \
  CODE_SIGN_IDENTITY="Apple Development" \
  N2T_BUNDLE_ID="$BUNDLE_ID" \
  "$@" >"$OUT/xcodebuild.log" 2>&1 || rc=$?

if [ -d "$OUT/ergebnis.xcresult" ]; then
  xcrun xcresulttool export attachments \
    --path "$OUT/ergebnis.xcresult" --output-path "$OUT" >/dev/null 2>&1 ||
    echo "Screenshots ließen sich nicht exportieren." >&2
fi

if [ "$rc" -eq 0 ]; then
  echo "Grün. Ergebnisse: $OUT"
  exit 0
fi

grep -E "error:|Error Domain|Testing failed|\*\* TEST" "$OUT/xcodebuild.log" | head -n 30 >&2 || true
GERAET='Unlock .* to Continue|device (is|was) locked|because it was locked|maximum number of (installed )?apps|No profiles for|No Account for Team|requires a provisioning profile|No signing certificate|errSecInternalComponent|not been explicitly trusted|Certificate is not trusted|Developer Mode disabled|enabling automation mode|Unable to find a destination|Failed Registering Bundle Identifier|maximum App ID limit'
if grep -qE "$GERAET" "$OUT/xcodebuild.log"; then
  nicht_bereit "$(grep -m 1 -E "$GERAET" "$OUT/xcodebuild.log" | cut -c1-300)"
fi
echo "Rot. Ergebnisse: $OUT" >&2
exit 1
