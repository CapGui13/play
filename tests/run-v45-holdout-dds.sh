#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_CORPUS_SEED=2026122642 SEF_RANDOM_ONLY=1000
d=random-v45-holdout
if [ ! -f "$d/dds-top16.json" ]; then
 node tests/sef-uniform-parallel.mjs prepare "$d" 0 4
 pids=();for i in 0 1 2 3; do node tests/sef-uniform-parallel.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!"); done
 for p in "${pids[@]}"; do wait "$p"; done
 node tests/sef-uniform-parallel.mjs assemble "$d"
fi
