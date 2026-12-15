# Spec Delta

## ADDED Requirements

### Requirement: Enrollment records where the Installation enrolled from
When `POST /v1/enroll` creates an Installation, the service SHALL store the request's source
address in full, and the country and city that address points to. An idempotent retry and every
other endpoint SHALL leave them unchanged. When the address or its location cannot be told, the
service SHALL store nothing for it and still enroll.

#### Scenario: A new Installation enrolls
- **WHEN** an enroll request creates an Installation from an address GeoLite2 places in a country
  and city
- **THEN** the response is `201 Created`, `{}`, and the row holds that address, its country and
  its city

#### Scenario: The enrollment is retried from somewhere else
- **WHEN** the same Installation repeats its enroll request with the same credential from a
  different address
- **THEN** the response is `200 OK`, `{}`, and the stored address, country and city are still the
  first request's

#### Scenario: The location cannot be told
- **WHEN** an Installation enrolls from an address GeoLite2 does not place, or before any GeoLite2
  database is available
- **THEN** the response is `201 Created`, the address is stored, and the country and city are empty

#### Scenario: A caller forges the forwarded address
- **WHEN** an enroll request carries its own `X-Forwarded-For` entries ahead of the one Neon's
  proxy appends
- **THEN** the stored address is the proxy's entry, not the caller's

### Requirement: The GeoLite2 database is refreshed once a month
A schedule SHALL download the current GeoLite2 City database once a month and replace the one the
service reads. A failed download SHALL leave the previous database in place.

#### Scenario: The download fails
- **WHEN** the monthly download fails or returns something that is not a GeoLite2 City database
- **THEN** enrollment keeps using the previous database, and the next scheduled run tries again

## MODIFIED Requirements

### Requirement: No credential or sensitive content in logs
Service logs SHALL NOT contain a bearer token, a full request body, a request's source address,
or raw database error detail that could echo back submitted values.

#### Scenario: A request fails validation
- **WHEN** an ingest request is rejected for a validation error
- **THEN** the logged record names the error class but not the request's content

#### Scenario: An Installation enrolls
- **WHEN** an enroll request is answered, whatever its outcome
- **THEN** no log record carries the address it came from, or its country or city
