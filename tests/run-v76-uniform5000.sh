#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_CORPUS_SEED=2026122655 SEF_RANDOM_ONLY=1000 SEF_DDS_REFERENCE=random-holdout-v37
export SEF_EXTENDED=1 SEF_NATIVE_STRONG=1 SEF_NATIVE_3NT_ROUTE=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1 SEF_COMPLETION_STOPS=1 SEF_LIMIT_CALIBRATION=1 SEF_GAMBLING=1 SEF_LIMIT_NATURAL_CHOICES=1 SEF_LIMIT_CHOICE_REFINEMENT=1 SEF_LIMIT_SECOND_FIT_JUDGMENT=1 SEF_LIMIT_NT_POLICY=native-only SEF_TWO_HEART_LIMIT=1 SEF_ROUDI_NATURAL_DIAMOND=1 SEF_ONE_REQUEST_PROJECTION=1 SEF_STAYMAN_NATURAL_NT=1 SEF_LANDY_NO_PREFERENCE=1 SEF_LANDY_NATIVE_STOP=1 SEF_MINOR_GAME_NT=1 SEF_MINOR_GAME_MISSING=direct
export SEF_GC55_REFINED=1 SEF_GC_X=1 SEF_GC_MINOR_OVERCALL=1 SEF_GC_DRURY=1 SEF_GC_REGULAR_PASS=1 SEF_GC_NATURAL_NT_COMPLETION=1 SEF_GC_NATURAL_MAJOR_COMPLETION=1 SEF_GC_NATURAL_MULTI_COMPLETION=1 SEF_GC_ACCURATE_ROUDI=1 SEF_GC_NATURAL_RKCB=1 SEF_GC_NATURAL_DELAYED_COMPLETION=1 SEF_GC_NATURAL_MAJOR_MINOR_SUPPORT=1 SEF_GC_NATURAL_FORCING_REBID=1 SEF_GC_NATURAL_NT_JUDGMENT=1
export CREOLE_ORT_DIR="$(pwd)/creole/v1/node_modules/onnxruntime-web/dist" CREOLE_MODEL="$(pwd)/model.onnx"
export SEF_CORPUS_SEED=2026122657 SEF_RANDOM_ONLY=5000 SEF_DDS_REFERENCE=random-holdout-v37
p=v76-uniform-5000-plan;d=v76-uniform-5000-filtered
node tests/sef-uniform-parallel.mjs prepare "$p" 0 4
if [ ! -f "$d/parallel-plan.json" ];then python tests/sef-v76-uniform-filter.py "$p" "$d";fi
if [ ! -f "$d/dds-top16.json" ];then
 pids=();for i in 0 1 2 3;do node tests/sef-uniform-parallel.mjs worker "$d" "$i" 4 >> "$d-dds-part$i.log" 2>&1 & pids+=("$!");done
 for p in "${pids[@]}";do wait "$p";done
 node tests/sef-uniform-parallel.mjs assemble "$d"
fi
run(){ local out="$1" flag="${2-}"; if [ ! -f "$out.json" ];then env $flag node tests/sef-single-call-bench.mjs "$d" "$out.json" >> "$out.log" 2>&1;fi; }
run "$d-control" & a=$!
run "$d-weak" 'SEF_GC_WEAK_MINOR_PAIR=1' & b=$!
wait "$a";wait "$b"
