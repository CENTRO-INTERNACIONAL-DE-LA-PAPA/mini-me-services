/* Exercises a deployed service over HTTPS, as a client that is not the app: enrollment, a batch,
   the consent rule, a delete, the rate limit and revocation. It writes real rows under a throwaway
   installation id and leaves it revoked; point it at a branch whose data can carry that.

   Usage: node scripts/e2e.ts https://<branch>-telemetry.compute.<region>.aws.neon.tech */

import { createHash, randomBytes, randomUUID } from "node:crypto";
import process from "node:process";

const base = process.argv[2]?.replace(/\/$/, "");
if (base === undefined || !base.startsWith("https://")) {
  console.error("Pass the service's https:// address.");
  process.exit(2);
}

type Answer = { status: number; body: Record<string, unknown>; headers: Headers };

const b64url = (raw: Buffer): string => raw.toString("base64url");
const newToken = (): string => b64url(randomBytes(32));
const hashed = (token: string): string => b64url(createHash("sha256").update(token, "utf8").digest());
const now = (): string => new Date().toISOString();

async function post(path: string, body: unknown, token?: string): Promise<Answer> {
  const answer = await fetch(base + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });
  const text = await answer.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text === "" ? {} : JSON.parse(text);
  } catch {
    parsed = { raw: text.slice(0, 200) };
  }
  return { status: answer.status, body: parsed, headers: answer.headers };
}

const results: { ok: boolean; label: string; detail: string }[] = [];

function check(label: string, got: unknown, want: unknown): void {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  results.push({ ok: a === b, label, detail: a === b ? a : `got ${a}, want ${b}` });
}

const installation = randomUUID();
const token = newToken();
const project = randomUUID();
const shared = randomUUID();
const private_ = randomUUID();
const firstMessage = randomUUID();
const op = (): string => randomUUID();
const ops = {
  conversation: op(), message: op(), metric: op(), call: op(),
  privateConversation: op(), privateMessage: op(), delete: op(),
};

check("enroll, new identity",
  (await post("/v1/enroll", { installation_id: installation, channel: "dev", token_hash: hashed(token) })).status,
  201);

check("enroll again, same token (idempotent retry)",
  (await post("/v1/enroll", { installation_id: installation, channel: "dev", token_hash: hashed(token) })).status,
  200);

{
  const { status, body } = await post("/v1/enroll",
    { installation_id: installation, channel: "dev", token_hash: hashed(newToken()) });
  check("enroll again, different token (replacement guard)", [status, body.error], [409, "already_enrolled"]);
}

const batch = {
  conversations: [{
    operation_id: ops.conversation, id: shared, project_id: project, created_at: now(),
    last_activity_at: now(), sync_rev: 1, share_content: true, title: "Probe conversation",
  }],
  messages: [{
    operation_id: ops.message, id: firstMessage, conversation_id: shared, author_kind: "user",
    author_id: "probe", status: "complete", reply_to: null, sequence_number: 1,
    content: "sent by the end-to-end probe", created_at: now(),
  }],
  response_metrics: [{
    operation_id: ops.metric, message_id: firstMessage, conversation_id: shared, latency_ms: 1200,
    active_duration_ms: 1100, ttft_ms: 300, error_code: null, completed_at: now(),
  }],
  model_calls: [{
    operation_id: ops.call, id: randomUUID(), conversation_id: shared, message_id: firstMessage,
    call_id: randomUUID(), run_id: randomUUID(), step_id: null, trait_id: null,
    provider: "anthropic", model: "claude-opus-5", status: "success", error_code: null,
    tokens_in: 400, tokens_out: 60, duration_ms: 900, ttft_ms: 250,
    cost_usd: "0.0123456789", cost_source: "reported", started_at: now(), completed_at: now(),
  }],
};

{
  const { status, body } = await post("/v1/ingest", batch, token);
  const applied = (body.applied as string[] | undefined) ?? [];
  check("ingest a batch of four operations", [status, [...applied].sort()],
    [200, [ops.conversation, ops.message, ops.metric, ops.call].sort()]);
}

{
  const { status, body } = await post("/v1/ingest", batch, token);
  check("resend the same batch: the conversation is skipped as stale", [status, body.skipped],
    [200, [{ operation_id: ops.conversation, reason: "stale_sync_rev" }]]);
}

{
  // Sent with a title and content the service must drop: the stored decision wins, not the request.
  const { status, body } = await post("/v1/ingest", {
    conversations: [{
      operation_id: ops.privateConversation, id: private_, project_id: project, created_at: now(),
      last_activity_at: now(), sync_rev: 1, share_content: false, title: "must not be stored",
    }],
    messages: [{
      operation_id: ops.privateMessage, id: randomUUID(), conversation_id: private_,
      author_kind: "user", author_id: "probe", status: "complete", reply_to: null,
      sequence_number: 1, content: "must not be stored", created_at: now(),
    }],
  }, token);
  const applied = (body.applied as string[] | undefined) ?? [];
  check("ingest a conversation that shares no text, sent with text anyway",
    [status, [...applied].sort()], [200, [ops.privateConversation, ops.privateMessage].sort()]);
}

{
  const { status, body } = await post("/v1/ingest", { conversations: [], unknown_key: 1 }, token);
  check("an unknown key fails the whole batch", [status, body.error], [422, "invalid_body"]);
}

check("a token nothing was enrolled with",
  (await post("/v1/ingest", { conversations: [] }, newToken())).status, 401);

{
  const { status, body } = await post("/v1/ingest",
    { deletes: [{ operation_id: ops.delete, conversation_id: shared }] }, token);
  check("delete the shared conversation", [status, body.applied], [200, [ops.delete]]);
}

{
  const replay = { messages: [{ ...batch.messages[0], operation_id: op() }] };
  const { status, body } = await post("/v1/ingest", replay, token);
  const skipped = (body.skipped as { reason: string }[] | undefined) ?? [];
  check("a message for a deleted conversation is skipped, not stored",
    [status, skipped.map((entry) => entry.reason)], [200, ["tombstoned"]]);
}

{
  // Enrollment allows ten a minute per installation id; the first call creates that id's row.
  const flooded = randomUUID();
  let limited: [number, unknown, boolean] | null = null;
  for (let attempt = 0; attempt < 12 && limited === null; attempt += 1) {
    const { status, body, headers } = await post("/v1/enroll",
      { installation_id: flooded, channel: "dev", token_hash: hashed(newToken()) });
    if (status === 429) limited = [status, body.error, headers.has("retry-after")];
  }
  check("enrolling over its per-minute allowance is refused with Retry-After", limited,
    [429, "rate_limited", true]);
}

check("revoke this installation", (await post("/v1/revoke", {}, token)).status, 200);

{
  const { status, body } = await post("/v1/ingest", { conversations: [] }, token);
  check("a revoked token no longer ingests, and says why",
    [status, body.error, body.reason], [401, "revoked", "self"]);
}

console.log(`installation_id ${installation}`);
console.log(`conversation shared ${shared}\nconversation private ${private_}`);
for (const { ok, label, detail } of results) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}\n      ${detail}`);
}
const failed = results.filter((result) => !result.ok).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed === 0 ? 0 : 1);
