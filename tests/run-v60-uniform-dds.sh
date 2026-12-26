#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_DDS_REFERENCE=random-holdout-v37 SEF_CORPUS_SEED=2026122649 SEF_RANDOM_ONLY=1000
d=random-v60-holdout
if [ ! -f "$d/dds-top16.json" ]; then
 node tests/sef-uniform-parallel.mjs prepare "$d" 0 4
 pids=();for i in 0 1 2 3; do node tests/sef-uniform-parallel.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!"); done
 for p in "${pids[@]}"; do wait "$p"; done
 node tests/sef-uniform-parallel.mjs assemble "$d"
fi
