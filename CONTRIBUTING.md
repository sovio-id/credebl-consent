# Contributing to CREDEBL Consent

Thanks for your interest in contributing! This project is maintained by AYANWORKS and is intended to become part of the [CREDEBL](https://github.com/credebl) project under [LF Decentralized Trust](https://www.lfdecentralizedtrust.org/). By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Getting started

Prerequisites: [Bun](https://bun.sh) (see `packageManager` in `package.json` for the version), PostgreSQL and a Keycloak instance.

```bash
bun install
cp apps/server/.env.sample apps/server/.env   # then fill in the values
bun run db:push
bun run dev:server
```

Environment variables and the API are documented in [dev.README.md](dev.README.md).

## Making changes

1. Open an issue first for larger changes so the approach can be discussed.
2. Fork the repository and create a branch from `main` (e.g. `feat/short-description` or `fix/short-description`).
3. Make your change, keeping it focused. Update the documentation when behaviour changes.
4. Make sure the checks CI runs pass locally:

   ```bash
   bun run check-types
   bun run build
   ```

5. Open a pull request against `main` describing what changed and why.

`main` is protected: changes land through pull requests, and the **Type-check and build** CI check must pass.

## Commit messages and sign-off (DCO)

Every commit must be signed off to certify the [Developer Certificate of Origin](https://developercertificate.org/). Add the sign-off with `-s`:

```bash
git commit -s -m "fix: short description"
```

This appends a `Signed-off-by: Your Name <you@example.com>` line. We follow [Conventional Commits](https://www.conventionalcommits.org/) prefixes such as `feat:`, `fix:`, `docs:`, `chore:` and `ci:`.

## Source file headers

New TypeScript source files should start with:

```ts
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS
```

## Security

Please do not report security vulnerabilities in public issues. Report them privately to the maintainers, for example through a [private GitHub security advisory](https://github.com/sovio-id/credebl-consent/security/advisories/new).

## License

By contributing, you agree that your contributions are licensed under the [Apache License 2.0](LICENSE).
