#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Supply the public V12 worker cache module from a known checkout, exact model
# and ONNX Runtime assets. Never fetch any assets or contact Railway here.
: "${CREOLE_SITE_ROOT:?Set CREOLE_SITE_ROOT to the checked-out V12 website}"
: "${CREOLE_MODEL:?Set CREOLE_MODEL to a local verified model}"
: "${CREOLE_NODE_MODULES:?Set CREOLE_NODE_MODULES to local node_modules with onnxruntime-web}"
root="$PWD/tests/browser-mask-fixture/creole/v1"
mkdir -p "$root"
for f in feature-encoder.mjs play-rules.mjs sef-masked-bid.mjs sef-transport-prototype.mjs; do ln -sf "$PWD/creole/v1/$f" "$root/$f"; done
ln -sf "$(realpath "$CREOLE_SITE_ROOT/creole/v1/asset-cache.mjs")" "$root/asset-cache.mjs"
ln -sf "$(realpath "$CREOLE_NODE_MODULES")" "$root/node_modules"
ln -sf "$(realpath "$CREOLE_MODEL")" "$root/creole-bids-half-storage.onnx"
printf '<!doctype html><meta charset=utf-8><title>Creole research fixture</title>' > tests/browser-mask-fixture/index.html
node tests/sef-browser-mask-positions.mjs
