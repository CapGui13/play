#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_EXTENDED=1 SEF_NATIVE_STRONG=1 SEF_NATIVE_3NT_ROUTE=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1 SEF_COMPLETION_STOPS=1 SEF_LIMIT_CALIBRATION=1 SEF_GAMBLING=1 SEF_LIMIT_NATURAL_CHOICES=1 SEF_LIMIT_CHOICE_REFINEMENT=1 SEF_LIMIT_SECOND_FIT_JUDGMENT=1 SEF_LIMIT_NT_POLICY=native-only SEF_TWO_HEART_LIMIT=1 SEF_ROUDI_NATURAL_DIAMOND=1 SEF_ONE_REQUEST_PROJECTION=1 SEF_STAYMAN_NATURAL_NT=1 SEF_LANDY_NO_PREFERENCE=1 SEF_LANDY_NATIVE_STOP=1 SEF_MINOR_GAME_NT=1 SEF_MINOR_GAME_MISSING=direct
export CREOLE_ORT_DIR="$(pwd)/creole/v1/node_modules/onnxruntime-web/dist" CREOLE_MODEL="$(pwd)/model.onnx"
run(){ local corpus="$1" out="$2" flag="${3-}"; if [ ! -f "$out.json" ]; then env $flag node tests/sef-single-call-bench.mjs "$corpus" "$out.json" >> "$out.log" 2>&1; fi; }
export SEF_CORPUS_SEED=2026122648
while [ ! -f gc-minor-overcall-v60-holdout/dds-top16.json ]; do sleep 5; done
run gc-minor-overcall-v60-holdout gc-minor-overcall-v60-holdout-control 'SEF_GC55_REFINED=1 SEF_GC_X=1' & a=$!
run gc-minor-overcall-v60-holdout gc-minor-overcall-v60-holdout-masked 'SEF_GC55_REFINED=1 SEF_GC_X=1 SEF_GC_MINOR_OVERCALL=1' & b=$!
wait "$a";wait "$b"
