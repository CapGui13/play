#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_DDS_REFERENCE=random-holdout-v37 SEF_CORPUS_SEED=2026122650
d=v60-minor-holdout800
if [ ! -f "$d/parallel-plan.json" ];then node tests/sef-v60-minor-holdout800-plan.mjs "$d";fi
if [ ! -f "$d/dds-top16.json" ];then
 pids=();for i in 0 1 2 3;do node tests/sef-uniform-parallel.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!");done
 for p in "${pids[@]}";do wait "$p";done
 node tests/sef-uniform-parallel.mjs assemble "$d"
fi
bash tests/run-v60-filtered-uniform.sh "$d" 2026122650
