# Design

## Context

`POST /v1/enroll` (`telemetry/src/routes/identity.ts`) inserts the `installations` row with
`ON CONFLICT (installation_id) DO NOTHING`, answers `201` when it inserted and `200` for a retry
with the same credential. The rate limiter (`telemetry/src/rate-limit.ts`) already reads the
caller's source address as the last `X-Forwarded-For` entry, the one Neon's proxy appends, and
counts it only under a hash. `maintenance` runs once a day from the `daily` trigger, at path `/`.
Object Storage is enabled on the `dev` Branch (`br-calm-surf-be2rq5fx`), and Neon injects its S3
credentials (`AWS_*`) into every Function there. Neon schedule triggers take a function path, so
one Function can serve two schedules on different paths.

## Goals / Non-Goals

**Goals:**
- Each new Installation's row holds its enrollment address, country and city.
- No request ever waits on MaxMind.

**Non-Goals:**
- Changing any request or response body, any status code, or any rate limit.
- Locating addresses already stored, or re-locating them when GeoLite2 changes.

## Decisions

These were made by the user:

1. **Only the address and the location derived from it**, recorded once at enrollment, in full,
   kept as long as the row. No identifier for the computer.
2. **An idempotent retry (`200`) keeps what the first request stored.** It is the same
   enrollment.
3. **Location comes from MaxMind GeoLite2 City**, held by the service.
4. **`maintenance` downloads it once a month into Object Storage**; `telemetry` reads it from
   there. Only `maintenance` holds the MaxMind credentials.
5. **Columns: `enrolled_ip inet`, `enrolled_country`, `enrolled_city`**, all nullable. `inet`
   rejects anything that is not an address and lets an abuse search match a whole network.
6. **The service deploy and the app release that rewrites the sharing text go out together.**

How each part runs:

- **In the request.** The enroll handler reads the source address, looks it up in the GeoLite2
  reader already open in its isolate, and writes the three columns in the same `INSERT` that
  creates the row. A retry inserts nothing, so it writes nothing; no extra statement is needed for
  Decision 2. Concurrent enrolls for the same id are already serialized by the primary key: only
  the one whose insert lands stores its address.
- **Source address.** Moves from `rate-limit.ts` into its own module, used by both the rate
  limiter and enroll, so the two can never disagree on whose address a request is. Enroll stores
  `NULL` where the rate limiter falls back to its shared "unknown" scope, and where the value does
  not parse as an address.
- **On cold start.** The `telemetry` isolate does not load the database at start. The first enroll
  in an isolate fetches the `.mmdb` file from the bucket and opens it; later enrolls reuse it. A
  failed fetch or a missing file leaves country and city `NULL` for that request, and the next
  enroll tries again. Ingest never touches it.
- **On the schedule.** A second trigger on `maintenance`, monthly, calls a new path `/geoip`. It
  downloads GeoLite2 City from MaxMind, extracts the `.mmdb`, checks that it opens as a GeoLite2
  City database, and only then overwrites the object in the bucket. A failed run changes nothing.
  The daily purge and sweep at `/` are untouched. A cached reader in a long-lived isolate goes
  stale until the isolate is replaced, which is acceptable for city-level data.
- **New dependencies.** `maxmind` (pure JavaScript reader for the `.mmdb` format, no native
  build) in `telemetry`; `@aws-sdk/client-s3` to read and write Object Storage with the injected
  credentials; a tar reader to extract the download in `maintenance`. All run on Node in a Neon
  Function with nothing installed beside them.

## Risks / Trade-offs

- [The address is personal data, and the app describes sharing as anonymous] → mini-me-v2's
  `installation-enroll-ip` rewrites that text and ships with this (Decision 6).
- [GeoLite2's licence requires attribution and deleting outdated copies] → The README credits
  MaxMind; the monthly run overwrites the only copy.
- [City-level location is approximate, and a VPN or a campus network shows its exit point] →
  Accepted: the country is the reliable part.
- [The first enroll after a cold start waits for a ~60 MB fetch from the same region] → Enrolls
  are rare (once per Installation); ingest is unaffected.
- [The MaxMind licence key was shared in a conversation] → Generate a new one in MaxMind and put it
  in `telemetry/.env` before the first deploy.

## Migration Plan

1. Run `0003` on `dev` (`br-calm-surf-be2rq5fx`); existing rows keep `NULL`.
2. `neon deploy` to `dev` with the MaxMind variables from `telemetry/.env`; this creates the bucket
   and the monthly trigger.
3. Invoke `maintenance` at `/geoip` once by hand, so the database exists before the first enroll.
4. Release with mini-me-v2. Rollback: deploy the previous Functions; the columns can stay.

## Open Questions

1. **When the monthly run happens.** Recommended: `0 4 2 * *` (04:00 UTC on the 2nd), an hour
   after the daily purge so the two never overlap. MaxMind publishes updates every week, so any day
   keeps the copy within its licence's 30 days.
2. **Object key.** Recommended: `geoip/GeoLite2-City.mmdb` in one bucket named `geoip`.
