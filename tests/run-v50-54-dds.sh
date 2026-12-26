#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_CORPUS_SEED=2026122644 SEF_RANDOM_ONLY=1600
d=gc54-v50-training
if [ ! -f "$d/dds-top16.json" ]; then
 node tests/sef-54-conditional-plan.mjs "$d"
 pids=();for i in 0 1 2 3; do node tests/sef-uniform-parallel.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!"); done
 for p in "${pids[@]}"; do wait "$p"; done
 node tests/sef-uniform-parallel.mjs assemble "$d"
fi
