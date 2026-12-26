#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_DDS_REFERENCE=random-holdout-v37
d="$1";export SEF_CORPUS_SEED="$2";variant="$3"
if [ ! -f "$d/parallel-plan.json" ];then node "tests/sef-${variant}-holdout-plan.mjs" "$d";fi
if [ ! -f "$d/dds-top16.json" ];then
 pids=();for i in 0 1 2 3;do node tests/sef-uniform-parallel.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!");done
 for p in "${pids[@]}";do wait "$p";done
 node tests/sef-uniform-parallel.mjs assemble "$d"
fi
bash "tests/run-${variant}.sh" "$d" "$SEF_CORPUS_SEED"
