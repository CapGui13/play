#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_EXTENDED=1 SEF_NATIVE_STRONG=1 SEF_NATIVE_3NT_ROUTE=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1 SEF_COMPLETION_STOPS=1 SEF_LIMIT_CALIBRATION=1 SEF_GAMBLING=1 SEF_LIMIT_NATURAL_CHOICES=1 SEF_LIMIT_CHOICE_REFINEMENT=1 SEF_LIMIT_SECOND_FIT_JUDGMENT=1 SEF_LIMIT_NT_POLICY=native-only SEF_TWO_HEART_LIMIT=1 SEF_ROUDI_NATURAL_DIAMOND=1 SEF_ONE_REQUEST_PROJECTION=1 SEF_STAYMAN_NATURAL_NT=1 SEF_LANDY_NO_PREFERENCE=1 SEF_LANDY_NATIVE_STOP=1 SEF_MINOR_GAME_NT=1 SEF_MINOR_GAME_MISSING=direct SEF_GC_X=1 SEF_GC55_REFINED=1
export CREOLE_ORT_DIR="$(pwd)/creole/v1/node_modules/onnxruntime-web/dist" CREOLE_MODEL="$(pwd)/model.onnx"
d=gc54-v54-holdout
while [ ! -f "$d/dds-top16.json" ]; do sleep 2;done
run(){ local name="$1";shift; if [ ! -f "$name.json" ]; then env "$@" node tests/sef-single-call-bench.mjs "$d" "$name.json" >> "$name.log" 2>&1; fi; }
run gc54-v54-control & a=$!
run gc54-v54-v48 SEF_GC54_PROJECT_REFINED=1 & b=$!
run gc54-v54-natural SEF_GC54_PROJECT_REFINED=1 SEF_GC54_NATURAL_TRY=1 & c=$!
wait "$a";wait "$b";wait "$c"
