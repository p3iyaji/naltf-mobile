#!/bin/sh
# Xcode 16+ expects dSYMs for all embedded frameworks. Prebuilt Hermes does not
# ship them, which triggers "Upload Symbols Failed" during App Store validation.
set -e

if [ "${CONFIGURATION}" != "Release" ]; then
  exit 0
fi

HERMES_BIN="${PODS_ROOT}/hermes-engine/destroot/Library/Frameworks/universal/hermes.xcframework/ios-arm64/hermes.framework/hermes"

if [ ! -f "$HERMES_BIN" ]; then
  HERMES_BIN="$(find "${PODS_ROOT}/hermes-engine" -path "*/ios-arm64/hermes.framework/hermes" -type f 2>/dev/null | head -n 1)"
fi

if [ -z "$HERMES_BIN" ] || [ ! -f "$HERMES_BIN" ]; then
  echo "warning: Hermes binary not found; skipping dSYM generation"
  exit 0
fi

DSYM_OUTPUT="${DWARF_DSYM_FOLDER_PATH}/hermes.framework.dSYM"

if [ -d "$DSYM_OUTPUT" ]; then
  echo "Hermes dSYM already present at $DSYM_OUTPUT"
  exit 0
fi

echo "Generating Hermes dSYM from $HERMES_BIN"
mkdir -p "${DWARF_DSYM_FOLDER_PATH}"
dsymutil "$HERMES_BIN" -o "$DSYM_OUTPUT" || true
