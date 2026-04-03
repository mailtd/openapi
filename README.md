# Mail.td OpenAPI Specification

Official OpenAPI 3.1.0 specifications for the [Mail.td](https://mail.td) developer email platform.

- **Base URL**: `https://api.mail.td`
- **Documentation**: [docs.mail.td](https://docs.mail.td)

## Repository Structure

```
specs/           # Split OpenAPI specs by feature
schemas/         # Shared schema definitions
parameters/      # Shared parameter definitions
responses/       # Shared error response definitions
security/        # Authentication scheme definitions
scripts/         # Build, bundle, and SDK generation scripts
sdks/            # SDK generation configs (output is gitignored)
dist/            # Bundled single-file spec (gitignored)
```

## Quick Start

```bash
npm ci
npm run lint          # Lint all specs with Spectral
npm run bundle        # Bundle into dist/openapi.yaml
npm run validate      # Validate bundled spec with Redocly
npm run docs:preview  # Preview API docs locally
```

## API Specs

| Spec | Description | Auth |
|------|-------------|------|
| `auth.yaml` | Account creation, login, domains | None |
| `mailbox.yaml` | Messages, attachments, read status | Free JWT / Pro Token |
| `pro-auth.yaml` | Pro user registration & login | None |
| `pro-management.yaml` | Domains, webhooks, tokens | Pro Token |
| `sandbox.yaml` | SMTP sandbox messages | Pro Token |
| `billing.yaml` | Subscription & billing | Pro Token |
| `websocket.yaml` | Real-time message notifications | Free JWT |

## Authentication

| Scheme | Format | Lifetime | Usage |
|--------|--------|----------|-------|
| Mailbox JWT | `Authorization: Bearer <jwt>` | 7 days | Free mailbox access |
| Pro API Token | `Authorization: Bearer tm_pro_...` | Long-lived | Pro features + mailbox access |

## SDK Generation

```bash
npm run sdk:typescript   # TypeScript (fetch)
npm run sdk:python       # Python
npm run sdk:go           # Go
npm run sdk:all          # All languages
```

Generated SDKs are placed in `sdks/<language>/src/`.

## CI/CD

- **PR/Push**: Lint all specs + bundle + validate
- **Push to main**: Bundle + deploy docs to GitHub Pages
- **Release tag**: Generate SDKs for all languages

## Contributing

1. Edit the relevant spec file in `specs/`
2. Run `npm run lint` to check for errors
3. Run `npm run bundle` to verify the bundled output
4. Submit a PR

## License

MIT
