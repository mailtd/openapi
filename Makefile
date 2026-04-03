.PHONY: lint bundle validate docs sdk-all clean

lint:
	npx spectral lint specs/*.yaml

bundle:
	node scripts/bundle.js

validate: bundle
	npx @redocly/cli lint dist/openapi.yaml

docs: bundle
	npx @redocly/cli build-docs dist/openapi.yaml -o docs/index.html

sdk-all: bundle
	bash scripts/generate-sdks.sh all

clean:
	rm -rf dist/ docs/ sdks/typescript/src sdks/python/src sdks/go/src
