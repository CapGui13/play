# Reproducible Creole asset generation

Build only the bidding policy from the pinned upstream and weight hash. A test branch
workflow (`beta/creole-browser` only) creates the static assets once, verifies parity,
commits them to that branch and removes the temporary workflow. No Pages deployment.
Runtime JavaScript and WASM are from npm onnxruntime-web 1.31.1, MIT.

This directory is excluded from production Pages artifacts; generated files are in
`creole/v1/`. The `GIB-BBO` profile is not the proprietary GIB executable.
