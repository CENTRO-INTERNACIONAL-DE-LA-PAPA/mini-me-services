# Tasks

## 1. Schema

- [ ] 1.1 Add `telemetry/migrations/0003_enrolled_location.sql` adding `enrolled_ip inet`,
  `enrolled_country text` and `enrolled_city text` to `installations`, and the same columns to
  `telemetry/docs/remote-schema.sql`; verify with `npm test` that `migrate.test.ts` expects
  `0003_enrolled_location` and passes

## 2. Source address

- [ ] 2.1 Move `clientAddress` from `rate-limit.ts` into its own module, used by the rate limiter
  unchanged, plus a variant for enroll that returns `null` instead of the "unknown" fallback or
  an unparseable value; verify with `npm run typecheck` and the existing rate-limit tests

## 3. Location in the request

- [ ] 3.1 Add the GeoIP module for `telemetry`: opens the `.mmdb` from Object Storage on first use
  in an isolate, caches the reader, and answers `{ country, city }` or `null`, never throwing;
  add `maxmind` and `@aws-sdk/client-s3`; verify with `npm run typecheck`
- [ ] 3.2 In the enroll handler, write `enrolled_ip`, `enrolled_country` and `enrolled_city` in
  the `INSERT`, and log none of them; verify with one test in `identity.test.ts`: a `201` stores
  the proxy's entry of a forged `X-Forwarded-For`, and a `200` retry from another address leaves
  it unchanged (country and city stay `NULL` there, with no database in the test)

## 4. Monthly download

- [ ] 4.1 Add `/geoip` to `maintenance`: download GeoLite2 City with `MAXMIND_ACCOUNT_ID` and
  `MAXMIND_LICENSE_KEY`, extract the `.mmdb`, check that it opens as GeoLite2 City, then overwrite
  the object; leave `/` as it is; verify with `npm run typecheck`
- [ ] 4.2 In `telemetry/neon.ts`, declare the `geoip` bucket, the monthly trigger on
  `maintenance` at `/geoip`, and the two MaxMind variables on `maintenance` as `required`; verify
  with `npm run typecheck`

## 5. Contract and docs

- [ ] 5.1 In `telemetry/docs/api-contract.md`, describe under `POST /v1/enroll` what a `201`
  stores and that nothing else writes it; the matching edit goes into mini-me-v2's copy; verify
  that the two copies read the same for `POST /v1/enroll`
- [ ] 5.2 In `telemetry/README.md`, add the MaxMind variables under Environment, the `/geoip` run
  under Functions, and the GeoLite2 attribution; verify by reading it against `neon.ts`

## 6. On the `dev` Branch (`br-calm-surf-be2rq5fx`), after asking

- [ ] 6.1 Run `npm run migrate` on `dev`; verify `schema_migrations` lists `0003_enrolled_location`
- [ ] 6.2 Run `neon deploy --project-id blue-band-19101509 --branch dev --no-env-pull --env .env`
  from `telemetry/`; verify `neon triggers list` shows the monthly trigger
- [ ] 6.3 Invoke `maintenance` at `/geoip` once; verify the object exists in the `geoip` bucket
- [ ] 6.4 Enroll a throwaway Installation with `scripts/e2e.ts`; verify its row holds this
  machine's public address, country and city

## Workflow follow-up

- Archive the change with `/openspec-archive-change`, syncing the `telemetry-service` delta.
- After asking, open the pull request into `dev`, linked to mini-me-v2's `installation-enroll-ip`.
