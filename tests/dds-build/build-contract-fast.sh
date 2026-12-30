#!/usr/bin/env bash
# Build the versioned PLAY browser DDS artifact without GitHub Actions.
# Usage: source emsdk_env.sh (Emscripten 5.0.7), then
#        bash tests/dds-build/build-contract-fast.sh /path/to/clean/dds/upstream
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="$(cd "$here/../../dds" && pwd)"
src="$(cd "${1:?DDS checkout required}" && pwd)"
test "$(git -C "$src" rev-parse HEAD)" = '70e33a4bb63214cda40b7471a214c5ea07b47662'
test -z "$(git -C "$src" status --porcelain --untracked-files=no)"
em++ --version | head -n 1 | grep -F '5.0.7'
# The same single-thread browser settings as PONS-DDS-BUILD's pinned build.
# Include all DDS translation units; dead code is discarded during LTO.
mapfile -t units < <(find "$src/library/src" -name '*.cpp' -print | sort)
em++ -O3 -flto -std=c++20 -fexceptions -fwasm-exceptions \
    -I"$src" -I"$src/library/src" "${units[@]}" "$here/dds_contract_fast.cpp" \
    -sWASM=1 -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=67108864 \
    -sSTACK_SIZE=8388608 -sMODULARIZE=1 -sEXPORT_NAME=createDdsModule \
    '-sEXPORTED_FUNCTIONS=["_dds_web_calc_table","_dds_web_solve_leads","_dds_web_solve_contract","_malloc","_free"]' \
    '-sEXPORTED_RUNTIME_METHODS=["ccall","getValue"]' -sENVIRONMENT=web,worker,node \
    --no-entry -o "$out/dds_web_contract_v1.js"
python3 "$src/web/patch_web_wasm.py" "$out/dds_web_contract_v1.js"
node "$src/web/tests/dds_web_wasm_node.mjs" "$out/dds_web_contract_v1.js" "$out/dds_web_contract_v1.wasm"
