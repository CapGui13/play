#!/bin/bash
set -e
cd "$(dirname "$0")/.."
while [ ! -f creole/v1/sef-54-prior.json ]; do sleep 5; done
python tests/sef-54-validate-prior.py gc-minor-v38-holdout
bash tests/run-v50-diagnostic.sh
