#!/bin/bash
set -euo pipefail

SPEC="dist/openapi.yaml"
LANG="${1:-all}"

if [ ! -f "$SPEC" ]; then
  echo "Error: $SPEC not found. Run 'npm run bundle' first."
  exit 1
fi

generate() {
  local generator=$1
  local output=$2
  local config=$3

  echo "==> Generating $generator SDK..."

  if [ -f "$config" ]; then
    npx @openapitools/openapi-generator-cli generate \
      -i "$SPEC" \
      -g "$generator" \
      -o "$output" \
      -c "$config" \
      --skip-validate-spec
  else
    npx @openapitools/openapi-generator-cli generate \
      -i "$SPEC" \
      -g "$generator" \
      -o "$output" \
      --skip-validate-spec
  fi

  echo "==> $generator SDK generated at $output"
}

case "$LANG" in
  typescript)
    generate "typescript-fetch" "sdks/typescript/src" "sdks/typescript/openapitools.json"
    ;;
  python)
    generate "python" "sdks/python/src" "sdks/python/openapitools.json"
    ;;
  go)
    generate "go" "sdks/go/src" "sdks/go/openapitools.json"
    ;;
  all)
    generate "typescript-fetch" "sdks/typescript/src" "sdks/typescript/openapitools.json"
    generate "python" "sdks/python/src" "sdks/python/openapitools.json"
    generate "go" "sdks/go/src" "sdks/go/openapitools.json"
    ;;
  *)
    echo "Unknown language: $LANG"
    echo "Usage: $0 [typescript|python|go|all]"
    exit 1
    ;;
esac
