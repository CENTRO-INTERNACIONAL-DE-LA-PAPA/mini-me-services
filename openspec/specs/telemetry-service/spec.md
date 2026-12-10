# telemetry-service Specification

## Purpose

Receives Mini-Me's usage data and keeps it: what every installation sends about how long replies
took, which models they used and what went wrong, plus the titles and message text of the
conversations whose users chose to share them. It is the only thing that reads those rows, it
answers only what `telemetry/docs/api-contract.md` describes, and it holds a conversation's data
no longer than the retention window once the app says to delete it.

What the desktop app must do — capture, queue, pace, own and delete locally — is specified in the
[mini-me-v2](https://github.com/CENTRO-INTERNACIONAL-DE-LA-PAPA/mini-me-v2) repository, whose
client these endpoints serve.

## Requirements

### Requirement: The service never stores text for a conversation not marked as shared
Every conversation upsert SHALL carry whether that conversation shares its text. The service
SHALL record it the first time it sees the conversation and SHALL NOT change it on a later upsert.
It SHALL drop a title or message content for a conversation whose record says text is not shared,
whatever a request contains, and SHALL still accept the rest of the request.

#### Scenario: A client bug sends content anyway
- **WHEN** an ingest request includes a message's content for a conversation recorded as not
  sharing its text
- **THEN** the service does not store that content, and the rest of the request's otherwise-valid
  data is still accepted

#### Scenario: A later upsert claims the opposite
- **WHEN** a conversation upsert arrives claiming a different sharing decision than the one the
  service recorded for that conversation
- **THEN** the recorded decision stands

### Requirement: Re-registering an active identity with a different credential is refused
The ingestion service SHALL refuse to accept a different credential for a telemetry identity
that already has one and is not revoked, so a second party cannot silently replace an existing
installation's credential. A retry presenting the same credential as an already-registered
identity SHALL succeed without error.

#### Scenario: A different credential is presented for an existing identity
- **WHEN** a registration request names a telemetry identity that already has an active
  credential, and presents a different one
- **THEN** the service refuses and the existing credential still authenticates afterward

### Requirement: Concurrent operations on the same conversation are serialized
Two ingestion requests that touch the same conversation, whether or not it exists yet, SHALL be
prevented from interleaving in a way that lets a delete and an upsert for it race past each
other's consistency checks. When a single request touches more than one conversation, the order
in which it serializes against other concurrent requests for each of them SHALL be the same
regardless of the order those conversations happen to appear within any given request, so that two
requests sharing multiple conversations can never deadlock against each other.

#### Scenario: A delete and an upsert for the same conversation arrive as separate requests
- **WHEN** one request deletes a conversation at nearly the same time a separate request upserts
  data for it
- **THEN** the two are resolved one after the other, never interleaved, and the conversation ends
  up deleted, not resurrected

#### Scenario: Two batches share two conversations in opposite orders
- **WHEN** one request's batch touches conversations X and Y in that order, and a concurrent
  request's batch touches the same two in the order Y then X
- **THEN** neither request is left waiting on the other indefinitely

### Requirement: Out-of-order conversation updates are rejected
A conversation upsert carrying an ordering value no greater than what is already stored SHALL be
rejected, so a delayed or out-of-order retry â€” including one caused only by a title change that
adds no new event â€” cannot overwrite newer data with older data.

#### Scenario: A stale retry arrives late
- **WHEN** an older conversation update arrives after a newer one was already accepted
- **THEN** the older update does not change the stored conversation

### Requirement: Deleted conversations are retained, then purged, with races prevented
An accepted delete SHALL immediately exclude the conversation and its dependent data from
ordinary queries and SHALL record a permanent tombstone in the same transaction as the delete.
This SHALL be a soft delete only â€” the conversation and its dependent data SHALL remain physically
present, not removed, for the whole retention period; only the scheduled purge or an
administrative immediate-erasure action SHALL ever physically remove them. The service SHALL
reject any later upsert for that conversation both before and after its retained data is purged.
Retained data SHALL be permanently purged after a configurable retention period (30 days by
default), leaving only the tombstone, with every dependent row removed as part of that same purge.
A repeated delete request SHALL NOT extend the retention period.

#### Scenario: Retained data stays physically present but hidden from ordinary queries
- **WHEN** a conversation is deleted and its retention period has not yet elapsed
- **THEN** the conversation, its messages, its model calls, and its response metrics all still
  physically exist in the database, while any query that excludes deleted conversations the
  ordinary way returns none of them

#### Scenario: Late upsert before purge
- **WHEN** an upsert for an already-deleted conversation arrives before its retained data is
  purged
- **THEN** the upsert is rejected and no data for that conversation reappears

#### Scenario: Late upsert after purge
- **WHEN** an upsert for a conversation arrives after its retention period has elapsed and its
  data was purged
- **THEN** the upsert is still rejected, checked against the permanent tombstone

#### Scenario: Purging removes every dependent row
- **WHEN** a conversation's retention period elapses
- **THEN** its messages, response metrics, and model calls are all removed along with it, leaving
  only its tombstone

### Requirement: Rate limits and quotas bound abuse, including in aggregate
Enrollment and ingestion SHALL be rate-limited per installation and per source IP, and ingestion
SHALL be bounded by a per-installation daily quota, a per-batch size/payload-size limit, and a
limit on the aggregate rate across all installations. A request exceeding a limit SHALL be
refused without being partially applied.

#### Scenario: Batch too large
- **WHEN** an ingest batch exceeds the configured size or payload limit
- **THEN** the service refuses the entire batch and nothing in it is stored

### Requirement: No credential or sensitive content in logs
Service logs SHALL NOT contain a bearer token, a full request body, or raw database error detail
that could echo back submitted values.

#### Scenario: A request fails validation
- **WHEN** an ingest request is rejected for a validation error
- **THEN** the logged record names the error class but not the request's content

### Requirement: An ingest batch is one transaction, acknowledged only once it commits
An ingest batch SHALL be applied in a single transaction. A repeated or retried batch SHALL NOT
create duplicate records. The service SHALL acknowledge accepted and safely-skipped operations by
their own operation id — never by the id of an entity — and SHALL send that acknowledgement only
after its transaction has committed, so that an operation the client dequeues is one the database
has already kept. An operation skipped because its conversation is tombstoned, or because its
update is older than what is stored, SHALL be acknowledged exactly like an applied one.

#### Scenario: A batch is sent twice
- **WHEN** the same ingest batch arrives twice, because the first response was lost
- **THEN** the data exists exactly once afterward

#### Scenario: The transaction fails after some entries were written
- **WHEN** an entry in a batch cannot be stored
- **THEN** nothing in that batch is stored and nothing in it is acknowledged

### Requirement: A revocation reports which kind it was
The service SHALL record whether an installation revoked its own credential or an administrative
action did, and SHALL report that distinction in every response that refuses a revoked identity,
so the client never has to guess which of the two happened. Its own revocation endpoint SHALL NOT
overwrite a reason already recorded.

#### Scenario: A revoked identity presents its credential
- **WHEN** an installation revoked by an administrative action presents its credential
- **THEN** the refusal names that it was an administrative revocation, not the installation's own

#### Scenario: A client revokes an already-revoked identity
- **WHEN** an installation whose credential an administrative action already revoked calls the
  revocation endpoint itself
- **THEN** the recorded reason still says it was administrative

### Requirement: Scheduled maintenance runs once a day
The retention purge and the rate-limit counter sweep SHALL run on a schedule, once a day, and
SHALL act only on deadlines that have already passed, so that running them again, or from
somewhere else, repeats the same no-op.

#### Scenario: Maintenance runs while nothing is due
- **WHEN** the scheduled run happens and no conversation's retention window has elapsed
- **THEN** nothing is removed
