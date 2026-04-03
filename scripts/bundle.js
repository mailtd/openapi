#!/usr/bin/env node

/**
 * Bundles split OpenAPI specs into a single file at dist/openapi.yaml (and optionally .json).
 *
 * Usage:
 *   node scripts/bundle.js          # produces dist/openapi.yaml
 *   node scripts/bundle.js --json   # also produces dist/openapi.json
 */

const fs = require("fs");
const path = require("path");
const YAML = require("yaml");

const SPECS_DIR = path.resolve(__dirname, "../specs");
const SCHEMAS_DIR = path.resolve(__dirname, "../schemas");
const PARAMS_DIR = path.resolve(__dirname, "../parameters");
const RESPONSES_DIR = path.resolve(__dirname, "../responses");
const SECURITY_DIR = path.resolve(__dirname, "../security");
const DIST_DIR = path.resolve(__dirname, "../dist");

function readYaml(filePath) {
  return YAML.parse(fs.readFileSync(filePath, "utf8"));
}

function resolveRef(ref, baseDir) {
  if (!ref || !ref.startsWith("..")) return null;
  const refPath = path.resolve(baseDir, ref.split("#")[0]);
  const fragment = ref.includes("#") ? ref.split("#")[1] : null;
  const content = readYaml(refPath);
  if (fragment) {
    const parts = fragment.split("/").filter(Boolean);
    let result = content;
    for (const part of parts) {
      result = result[part];
    }
    return result;
  }
  return content;
}

function resolveAllRefs(obj, baseDir, schemas, params, responses) {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => resolveAllRefs(item, baseDir, schemas, params, responses));
  }
  if (typeof obj !== "object") return obj;

  if (obj.$ref && typeof obj.$ref === "string" && (obj.$ref.startsWith("..") || obj.$ref.startsWith("./"))) {
    const ref = obj.$ref;
    const refPath = ref.split("#")[0];
    const absPath = path.resolve(baseDir, refPath);
    const relToRoot = path.relative(path.resolve(__dirname, ".."), absPath);

    // Determine which component bucket this belongs to
    if (relToRoot.startsWith("schemas/")) {
      const name = path.basename(refPath, ".yaml");
      if (!schemas[name]) {
        schemas[name] = resolveAllRefs(readYaml(absPath), path.dirname(absPath), schemas, params, responses);
      }
      return { $ref: `#/components/schemas/${name}` };
    } else if (relToRoot.startsWith("parameters/")) {
      const name = path.basename(refPath, ".yaml");
      if (!params[name]) {
        params[name] = resolveAllRefs(readYaml(absPath), path.dirname(absPath), schemas, params, responses);
      }
      return { $ref: `#/components/parameters/${name}` };
    } else if (relToRoot.startsWith("responses/")) {
      const name = path.basename(refPath, ".yaml");
      if (!responses[name]) {
        responses[name] = resolveAllRefs(readYaml(absPath), path.dirname(absPath), schemas, params, responses);
      }
      return { $ref: `#/components/responses/${name}` };
    } else if (relToRoot.startsWith("security/")) {
      // Inline security scheme refs
      const resolved = resolveRef(ref, baseDir);
      return resolved;
    }
  }

  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    result[key] = resolveAllRefs(value, baseDir, schemas, params, responses);
  }
  return result;
}

function main() {
  const outputJson = process.argv.includes("--json");

  // Read all spec files
  const specFiles = fs
    .readdirSync(SPECS_DIR)
    .filter((f) => f.endsWith(".yaml"))
    .sort();

  const allPaths = {};
  const allTags = [];
  const allSchemas = {};
  const allParams = {};
  const allResponses = {};
  const allSecuritySchemes = {};
  const tagNames = new Set();

  for (const file of specFiles) {
    const filePath = path.join(SPECS_DIR, file);
    const spec = readYaml(filePath);
    const specsDir = path.dirname(filePath);

    // Collect tags
    if (spec.tags) {
      for (const tag of spec.tags) {
        if (!tagNames.has(tag.name)) {
          tagNames.add(tag.name);
          allTags.push(tag);
        }
      }
    }

    // Collect and resolve security schemes
    if (spec.components?.securitySchemes) {
      for (const [name, scheme] of Object.entries(spec.components.securitySchemes)) {
        if (scheme.$ref) {
          allSecuritySchemes[name] = resolveRef(scheme.$ref, specsDir);
        } else {
          allSecuritySchemes[name] = scheme;
        }
      }
    }

    // Collect and resolve paths
    if (spec.paths) {
      for (const [pathKey, pathValue] of Object.entries(spec.paths)) {
        allPaths[pathKey] = resolveAllRefs(pathValue, specsDir, allSchemas, allParams, allResponses);
      }
    }
  }

  // Build bundled spec
  const bundled = {
    openapi: "3.1.0",
    info: {
      title: "Mail.td API",
      version: "2.0.0",
      description: [
        "Developer email platform for testing and automation. Create test inboxes, receive emails via REST API, and automate email testing in CI/CD pipelines.",
        "",
        "## Quick Start",
        "",
        "1. `GET /api/challenge` — get a proof-of-work challenge",
        "2. `POST /api/accounts` — create a mailbox (returns a JWT token)",
        "3. `GET /api/accounts/{account_id}/messages` — fetch emails using the token",
        "",
        "## Authentication",
        "",
        "All authenticated endpoints require: `Authorization: Bearer <token>`",
        "",
        "- **Mailbox tokens**: JWT, valid for 7 days. Obtained from `POST /api/accounts` or `POST /api/token`.",
        "- **Pro API tokens**: Long-lived, prefixed with `tm_pro_`. Created via `POST /api/user/tokens`.",
        "",
        "## Pagination",
        "",
        "List endpoints return up to 30 items per page.",
        "",
        "## Rate Limits",
        "",
        "- Free plan: 20 requests/second per IP",
        "- Pro plan: 50 requests/second per IP",
        "",
        "## Full Documentation",
        "",
        "[docs.mail.td](https://docs.mail.td)",
      ].join("\n"),
      contact: {
        name: "Mail.td",
        url: "https://docs.mail.td",
      },
    },
    servers: [{ url: "https://api.mail.td" }],
    tags: allTags,
    paths: allPaths,
    components: {},
  };

  if (Object.keys(allSecuritySchemes).length > 0) {
    bundled.components.securitySchemes = allSecuritySchemes;
  }
  if (Object.keys(allSchemas).length > 0) {
    bundled.components.schemas = allSchemas;
  }
  if (Object.keys(allParams).length > 0) {
    bundled.components.parameters = allParams;
  }
  if (Object.keys(allResponses).length > 0) {
    bundled.components.responses = allResponses;
  }

  // Write output
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const yamlOutput = YAML.stringify(bundled, { lineWidth: 120 });
  fs.writeFileSync(path.join(DIST_DIR, "openapi.yaml"), yamlOutput);
  console.log(`Bundled ${specFiles.length} specs → dist/openapi.yaml (${Object.keys(allPaths).length} paths, ${Object.keys(allSchemas).length} schemas)`);

  if (outputJson) {
    fs.writeFileSync(path.join(DIST_DIR, "openapi.json"), JSON.stringify(bundled, null, 2));
    console.log("Also wrote dist/openapi.json");
  }
}

main();
