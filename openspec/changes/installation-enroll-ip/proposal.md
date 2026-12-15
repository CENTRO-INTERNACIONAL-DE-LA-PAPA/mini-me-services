# Proposal

## Why

The team needs to know roughly where Mini-Me is used: the country, and the city where it can be
told, for example to see which workshops and sites an installation came from. The service already
sees every enroll request's public IP address, and uses it only to count rate limits under a hash
it cannot read back. Nothing records where an installation registered from. Storing it was
approved, and workshop participants are told about it.

## What Changes

- When `POST /v1/enroll` creates an Installation (`201`), the service stores in its
  `installations` row:
  - `enrolled_ip`: the request's source address, in full, read the way the rate limiter already
    reads it (the last `X-Forwarded-For` entry, the one Neon's proxy appends);
  - `enrolled_country` and `enrolled_city`: where that address points, looked up in a MaxMind
    GeoLite2 City database held by the service, with no outside call during the request.
- An idempotent retry (`200`) and every other endpoint never write these columns. They are kept
  for as long as the row exists.
- A missing address, an address GeoLite2 does not know, or a database not yet available leaves the
  column empty; enrollment never fails for it.
- The `maintenance` Function downloads the current GeoLite2 City database once a month into the
  Branch's Object Storage, where the `telemetry` Function reads it.
- Logs never carry a source address.

**Wire contract:** request and response bodies and status codes are unchanged. The contract's
`POST /v1/enroll` section gains a description of what a `201` stores; the app's copy
(`docs/usage-data-api-contract.md` in mini-me-v2) changes with it. App-side change: mini-me-v2's
`installation-enroll-ip`, which also rewrites the app's description of sharing, which today calls
it anonymous.

Out of scope:

- A history of addresses or locations, or updating them after enrollment.
- A retention window for these columns, beyond the row's own lifetime.
- Any identifier for the computer.
- Back-filling installations enrolled before this change: their columns stay empty.
- Any read endpoint for these values; reading them stays an administrative act.

New external service: MaxMind, contacted once a month from `maintenance`, never inside a request.
New credentials: `MAXMIND_ACCOUNT_ID` and `MAXMIND_LICENSE_KEY` on `maintenance`. New cost: none
(GeoLite2 is free under its licence; Object Storage holds one file of about 60 MB, and one more
`maintenance` run a month).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `telemetry-service`: enrollment records where the Installation enrolled from; the GeoLite2
  database is refreshed monthly; logs never carry a source address.

## Impact

- `telemetry/migrations/0003_enrolled_location.sql`, `telemetry/docs/remote-schema.sql`.
- `telemetry/src/routes/identity.ts` (enroll), `telemetry/src/rate-limit.ts` (the source address
  moves to a module both use), a new GeoIP module for `telemetry`, and `telemetry/src/maintenance.ts`
  for the download.
- `telemetry/neon.ts`: a bucket, a monthly trigger, and the two MaxMind variables on `maintenance`.
- `telemetry/package.json`: a reader for MaxMind's database format, and an S3 client for Object
  Storage.
- `telemetry/docs/api-contract.md`, `telemetry/README.md`.
