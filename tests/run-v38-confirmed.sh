#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export SEF_EXTENDED=1 SEF_NATIVE_STRONG=1 SEF_NATIVE_3NT_ROUTE=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1 SEF_COMPLETION_STOPS=1 SEF_LIMIT_CALIBRATION=1 SEF_GAMBLING=1 SEF_LIMIT_NATURAL_CHOICES=1 SEF_LIMIT_CHOICE_REFINEMENT=1 SEF_LIMIT_SECOND_FIT_JUDGMENT=1 SEF_LIMIT_NT_POLICY=native-only SEF_TWO_HEART_LIMIT=1 SEF_ROUDI_NATURAL_DIAMOND=1 SEF_ONE_REQUEST_PROJECTION=1 SEF_STAYMAN_NATURAL_NT=1 SEF_LANDY_NO_PREFERENCE=1 SEF_LANDY_NATIVE_STOP=1 SEF_MINOR_GAME_NT=1 SEF_MINOR_GAME_MISSING=direct
export CREOLE_ORT_DIR="$(pwd)/node_modules/onnxruntime-web/dist" CREOLE_MODEL="$(pwd)/model.onnx"
run(){ local corpus="$1" out="$2" flag="${3-}"; if [ ! -f "$out.json" ]; then env $flag node tests/sef-single-call-bench.mjs "$corpus" "$out.json" >> "$out.log" 2>&1; fi; }
run minor-game-holdout minor-game-v38-control & a=$!
run minor-game-holdout minor-game-v38-54 SEF_GC54=1 & b=$!
run minor-game-holdout minor-game-v38-55 SEF_GC55=1 & c=$!
wait "$a";wait "$b";wait "$c"
run landy-double-holdout2 landy-double-v38-control & a=$!
run landy-double-holdout2 landy-double-v38-gcx SEF_GC_X=1 & b=$!
wait "$a";wait "$b"
run two-heart-holdout gcfit-v38-control & a=$!
run two-heart-holdout gcfit-v38-experiment SEF_GC_FIT=1 & b=$!
wait "$a";wait "$b"
