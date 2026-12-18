# CREDEBL Consent

Consent Management Service for the [CREDEBL](https://credebl.id) platform, built for the Digital Personal Data Protection (DPDP) Act 2023.

> **Project status:** this repository is intended to become part of the [CREDEBL](https://github.com/credebl) project under [LF Decentralized Trust](https://www.lfdecentralizedtrust.org/). Until then it is maintained by AYANWORKS.

It provides APIs to create and fetch **consent notices**, issue signed **consent receipts** (submit consent records), and handle **consent withdrawal**. The data model follows [ISO/IEC TS 27560](https://www.iso.org/obp/ui/en/#iso:std:iso-iec:ts:27560:ed-1:v1:en) and the [Data Privacy Vocabulary (DPV)](https://w3c.github.io/dpv/guides/consent-27560).

## Documentation

Full documentation (setup, environment variables, authentication, API reference, sequence diagram) is in [dev.README.md](dev.README.md).

## Quick start

Prerequisites: [Bun](https://bun.sh), PostgreSQL and a Keycloak instance.

```bash
bun install
cp apps/server/.env.sample apps/server/.env   # then fill in the values
bun run db:push
bun run dev:server
```

See the [environment variable reference](dev.README.md#3-setup) for details on each setting.

## Repository layout

- `apps/server` – the consent service API
- `packages/db` – database schema and migrations
- `packages/env` – environment validation
- `packages/config` – shared configuration

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License and copyright

Copyright 2026 AYANWORKS.

Licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution. Source files carry an `SPDX-License-Identifier: Apache-2.0` header.
