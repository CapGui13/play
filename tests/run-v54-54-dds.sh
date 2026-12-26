#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_CORPUS_SEED=2026122645 SEF_RANDOM_ONLY=400 SEF_DDS_REFERENCE=random-holdout-v37
d=gc54-v54-holdout
if [ ! -f "$d/dds-top16.json" ]; then
 node tests/sef-54-conditional-plan.mjs "$d"
 pids=();for i in 0 1 2 3; do node tests/sef-uniform-parallel-reference.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!"); done
 for p in "${pids[@]}"; do wait "$p"; done
 node tests/sef-uniform-parallel-reference.mjs assemble "$d"
fi
