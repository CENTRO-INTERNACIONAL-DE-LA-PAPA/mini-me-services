# Working on Mini-Me services

What each service is and how they relate to the desktop app is in `README.md`.
The specs and the change workflow are in `openspec/`; follow them exactly.

The desktop app lives in a separate repository
([mini-me-v2](https://github.com/CENTRO-INTERNACIONAL-DE-LA-PAPA/mini-me-v2)). Its client and
this service are written against the same wire contract, kept as a copy in each repository.
**Any change to an endpoint, a field, a status code or a limit is a change to both.** Say so in
the proposal, and open the matching pull request on the other side.

## Who decides

The user designs the architecture and makes the decisions, and is responsible for what the code
does. AI speeds up the coding; it does not decide for the user.

- When a choice comes up (structure, naming, an approach, a trade-off), lay out the options
  with a recommendation and let the user choose. Do not pick one and carry on.
- Work one task at a time. When it is done, stop: show what changed and why, then wait until the
  user has reviewed it before starting the next one.
- In a plan, a decision is one the user made. A choice made while drafting goes under "Open
  questions", with options and a recommendation, until the user settles it.
- Do only what the task says. Something else worth fixing, found along the way, is reported and
  left alone until the user asks for it.
- When a task is done, report it the same way each time: the files changed as `path:line` links;
  why each change is there; what deserves a careful look; and how to check it works.

## Picking up work

- Run `openspec list` first. If a change is active, continue it.
- If none is active, ask the user what the next change is, and confirm its scope before writing
  any artifacts.
- During planning, ask instead of assuming; the user prefers questions to guesses.

## Builds and tests

- `npm ci`, `npm run typecheck` and `npm test` may be run directly. The suite starts a real
  Postgres in Docker, so Docker must be running; a failure to start a container is an
  environment problem, not a test failure.
- `npm run migrate` and `neon deploy` act on a live Neon branch. Ask the user before either,
  saying which branch, and wait for a yes.
- Mark a task done only after a run confirms it.

## Deploying

`neon deploy` applies `telemetry/neon.ts` to one Neon branch. The details — the command, why
`--no-env-pull` matters, which account the CLI must be signed in as, and that deploying arms the
daily maintenance trigger — are in `telemetry/README.md`. Never deploy to a branch the user did
not name.

## Finishing a change

1. Archive the change (`/openspec-archive-change`), syncing its delta specs into
   `openspec/specs/`.
2. Ask the user, then open the change's pull request into `dev`.

## Commits

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org):
  `<type>(<optional scope>): <description>`, for example `feat(ingest): acknowledge each
  operation by its id`. Use the types `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci`,
  `perf`, `style` and `chore`. Do not use `!` after the type; describe a breaking change in a
  `BREAKING CHANGE:` footer instead.
- Branch names are `<type>/<short-kebab-name>`, with the same types.
- Commit, issue and PR messages carry no Claude co-author or attribution trailers.

## Branches and pull requests

- Ask the user before every commit, push, merge or pull request, saying what goes where, and
  wait for a yes.
- `dev` is where all work lands. Nothing is pushed or merged to `main` by Claude. When enough has
  gathered on `dev`, the user merges `dev` into `main`.
- Small, non-breaking changes (documentation, comments, config that changes no behaviour) are
  committed and pushed directly to `dev`.
- Anything that changes behaviour, and every OpenSpec change, is developed on its own branch from
  `dev` and reaches `dev` through a pull request into `dev`, merged with a merge commit
  (`gh pr merge --merge`) once the user has approved it.
- Every PR targets `dev`. The only PR into `main` is the one that merges `dev` into `main`.
- CI runs on pull requests into `dev` or `main`, each workflow only for its own folder: the
  telemetry tests when `telemetry/` changes, the site's build when `web/` changes. Direct pushes
  to `dev` are not tested.
- When unsure whether a change is small, ask.

### Pull request template

```markdown
## Summary
What this changes and why, in one to three sentences.

Closes #…
OpenSpec change: `openspec/changes/<name>/`
Desktop side: <link to the mini-me-v2 PR, when the contract moved>
(Keep only the links that apply.)

## Changes
- …

## How it was tested
- [ ] `cd telemetry && npm run typecheck`
- [ ] `cd telemetry && npm test`
- [ ] Against a deployed branch: …

## Notes for review
Risks, follow-ups, decisions the reviewer should know about.
```

## Code conventions

- Put imports at the top of the file. Import inside a function only for a reason you can name,
  and state it in a comment.
- Write a block of code once: its second copy becomes a helper in the file of its concern, never
  in a catch-all module.
- Read rows and other positional data into named types, not tuples of more than three.
- A function that does several things in turn is split into named steps.
- Delete code nothing calls, exports nothing imports, and code that exists only for a test.
- Every request body is parsed by a `.strict()` Zod schema: an unknown key fails the whole
  request rather than being dropped.
- A client error is answered with a `4xx` the caller can act on, never a `5xx`.
- Nothing that quotes a credential, a request body or a database error's own detail reaches a
  log.

## Tests

No test by default. A test exists only to catch a failure that exercising the service would not
show, or that would cost data. Write or keep one only when it guards against:

1. **Lost or damaged data:** migrations, the ingest transaction, the retention purge, anything
   that deletes.
2. **Disagreeing with the app:** the wire contract — the shapes, status codes and
   acknowledgement semantics the desktop client is written against.
3. **Crashes or wrong behaviour on input the service does not control:** malformed bodies,
   oversized batches, a client that repeats or reorders operations.
4. **Safety:** a credential that must not authenticate, a revocation that must hold, text that
   must never be stored for a conversation that shares none.
5. **Silently wrong results:** rate-limit counting, `sync_rev` ordering, retention deadlines.

Everything else is not tested: what TypeScript catches, one-line lookups, constants, and what a
dependency already guarantees (testing how our code uses it is fine).

- At most one test per guarded behaviour, with the smallest input that shows it.
- No skipped tests, and no code that exists only for a test.
- Tests live in `telemetry/tests/` as `<module>.test.ts` and run against a real Postgres.

## Comments

A comment is written for someone who opens the file a year from now and sees only the code as it
is. It must still be true and useful if the git history and the conversation were deleted.

- Write only what the code cannot say: what a non-obvious function or type is for, why a choice
  was made (as a present-tense fact: a constraint, an invariant, an outside quirk), contracts
  (units, side effects, errors) that names and types don't show, warnings about what breaks if
  the code is "simplified", and pointers to the contract or an issue.
- Never describe the change: no history, no edit markers, no references to the conversation or
  the user, no notes about removed code. That belongs in the commit or PR.
- Don't narrate the obvious, don't restate names or types, and don't hedge. Improve a name rather
  than explain it.
- One line by default. Not every function needs a comment.
- No divider or banner comments.
- When a change makes an existing comment wrong, reword it. Leave other existing comments alone.
