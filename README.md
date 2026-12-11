# Mini-Me services

The backend services the Mini-Me desktop app talks to. The app itself lives in
[mini-me-v2](https://github.com/CENTRO-INTERNACIONAL-DE-LA-PAPA/mini-me-v2). Nothing here ships
inside it: each service is deployed on its own, and the two repositories release independently.

One service so far, and the Mini-Me website.

## `telemetry/`

The ingestion service for Mini-Me's usage data — how long replies take, which models they used,
what went wrong, and the conversations whose text the user chose to share. A Neon Function (Hono,
`pg`, Zod) in front of the `mini-me-telemetry` Neon Postgres project.

See [`telemetry/README.md`](telemetry/README.md) for its environment, its commands and how it is
deployed.

## `web/`

The Mini-Me website: a static page that offers the latest desktop builds for each system, read
from `mini-me-v2`'s GitHub releases. Published to GitHub Pages at
<https://centro-internacional-de-la-papa.github.io/mini-me-services/>. It is not a service: it
calls nothing here.

See [`web/README.md`](web/README.md) for its commands and how it is published.

## The contract with the app

[`telemetry/docs/api-contract.md`](telemetry/docs/api-contract.md) describes the `/v1` endpoints
the app calls. The desktop repository keeps its own copy, because its client is written against
the same document: **a change to one is a change to both**, in the same pull request on each side
wherever that is possible.

The app and the service share no generated code. The request shapes exist twice — Zod schemas
here, Rust structs there — and every schema is `.strict()`, so a field that drifts apart fails the
whole batch with a `422` rather than being silently dropped.

## Working here

`openspec/` holds the specs and the change workflow; `CLAUDE.md` holds the conventions. Both
mirror the desktop repository's, narrowed to what a backend service needs.
