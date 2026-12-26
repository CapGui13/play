#!/bin/bash
set -e
cd "$(dirname "$0")/.."
while [ ! -f gc54-v50-training/dds-top16.json ]; do sleep 5; done
python tests/sef-54-train-prior.py gc54-v50-training creole/v1/sef-54-prior.json
