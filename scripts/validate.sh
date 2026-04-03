#!/bin/bash
set -euo pipefail

echo "==> Linting individual specs with Spectral..."
npx spectral lint specs/*.yaml

echo ""
echo "==> Bundling specs..."
node scripts/bundle.js

echo ""
echo "==> Validating bundled spec with Redocly..."
npx @redocly/cli lint dist/openapi.yaml

echo ""
echo "==> All checks passed."
