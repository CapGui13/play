#!/bin/bash
set -e
cd "$(dirname "$0")/.."
if [ ! -f random-holdout-v37/dds-top16.json ]; then SEF_CORPUS_SEED=2026122638 SEF_RANDOM_ONLY=2000 node tests/sef-uniform-optimized.mjs random-holdout-v37 >> random-holdout-v37-gen.log 2>&1; fi
export SEF_CORPUS_SEED=2026122638 SEF_RANDOM_ONLY=2000
export SEF_EXTENDED=1 SEF_NATIVE_STRONG=1 SEF_NATIVE_3NT_ROUTE=1 SEF_OPENING_JUDGMENT=1 SEF_USER_AGREEMENTS=1 SEF_COMPLETION_STOPS=1 SEF_LIMIT_CALIBRATION=1 SEF_GAMBLING=1 SEF_LIMIT_NATURAL_CHOICES=1 SEF_LIMIT_CHOICE_REFINEMENT=1 SEF_LIMIT_SECOND_FIT_JUDGMENT=1 SEF_LIMIT_NT_POLICY=native-only SEF_TWO_HEART_LIMIT=1 SEF_ROUDI_NATURAL_DIAMOND=1 CREOLE_ORT_DIR="$(pwd)/node_modules/onnxruntime-web/dist" CREOLE_MODEL="$(pwd)/model.onnx"
if [ ! -f random-holdout-v37-v31.json ]; then node frozen-v31/tests/sef-full-auction-bench-resume.mjs random-holdout-v37 random-holdout-v37-v31.json >> random-holdout-v37-v31.log 2>&1 & p=$!; fi
if [ ! -f random-holdout-v37-v37.json ]; then SEF_ONE_REQUEST_PROJECTION=1 SEF_LANDY_NO_PREFERENCE=1 SEF_LANDY_NATIVE_STOP=1 SEF_MINOR_GAME_NT=1 SEF_MINOR_GAME_MISSING=direct node frozen-v37/tests/sef-full-auction-bench-resume.mjs random-holdout-v37 random-holdout-v37-v37.json >> random-holdout-v37-v37.log 2>&1 & q=$!; fi
for pid in "$p" "$q"; do if [ -n "$pid" ]; then wait "$pid"; fi; done
