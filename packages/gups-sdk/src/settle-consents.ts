import { ConnectionFatalError, type GupsClient, RemoteError, RequestNotSentError } from "./client-core";
import type { Call, SettleConsent, SettleEntry, SettleRefusal, SettleScope } from "./generated/protocol";

type SettleCall = Extract<Call, { type: "settle" }>["call"];
type Body<T extends SettleCall["type"]> = Omit<Extract<SettleCall, { type: T }>, "type">;

/** A settle decision whose reply was lost: it may or may not have applied. Read the grant's
 * outcome (`readSettleGrantOutcome`) before deciding again; never resend it on a guess. */
export class SettleOutcomeUnknownError extends Error {
  constructor(readonly reason: unknown) { super("Settle decision outcome unknown; read the grant's outcome before deciding again"); }
}

/** The daemon decided and changed nothing: a definite answer. */
export class SettleRefusedError extends Error {
  constructor(readonly refusal: SettleRefusal) { super(`Settle decision refused: ${refusal.type}`); }
}

async function decide(client: GupsClient, call: SettleCall) {
  // A synchronous refusal (an un-negotiated feature) is raised before anything is sent.
  const pending = client.call({ type: "settle", call });
  try {
    const reply = await pending;
    if (reply.type !== "settle") throw new SettleOutcomeUnknownError("Unexpected settle reply");
    if (reply.reply.type === "refused") throw new SettleRefusedError(reply.reply.refusal);
    return reply.reply;
  } catch (error) {
    // This call's own preflight refused it unsent, or the daemon answered this call: known.
    if (error instanceof RequestNotSentError) throw error;
    if (error instanceof RemoteError && !(error instanceof ConnectionFatalError)
      && !["outcome_unknown", "internal", "protocol"].includes(error.detail.code)) throw error;
    // A connection-wide fatal frame, an explicit unknown, a lost transport or an unexpected
    // reply leaves it unknown.
    if (error instanceof SettleOutcomeUnknownError || error instanceof SettleRefusedError) throw error;
    throw new SettleOutcomeUnknownError(error);
  }
}

async function read(client: GupsClient, call: SettleCall) {
  const reply = await client.call({ type: "settle", call });
  if (reply.type !== "settle") throw new Error("Expected settle reply");
  return reply.reply;
}

/** Writes the server settings with a settle-role intent for one of its lists, bound to the
 * store epoch the caller read them from. */
export async function writeSettleSettings(client: GupsClient, input: Body<"write_settings">) {
  // Each operation is built from its own fields: a wider object never picks another one.
  const { document, expected_revision, intent, store_epoch } = input;
  const reply = await decide(client, { type: "write_settings", document, expected_revision, intent, store_epoch });
  if (reply.type !== "written") throw new SettleOutcomeUnknownError("Unexpected settle reply");
  return reply.written;
}

/** Decides a project's own settle scope (`stored`): its stored script's consent, or whether
 * it runs the inherited environment script. */
export async function decideProjectSettle(client: GupsClient, input: Body<"decide">) {
  const reply = await decide(client, { type: "decide", intent: input.intent, store_epoch: input.store_epoch });
  if (reply.type !== "decided") throw new SettleOutcomeUnknownError("Unexpected settle reply");
  return reply.decided;
}

/** A project's settle consents as its resolution reads them, or `null` when it is not a live
 * catalog project. */
export async function readProjectSettle(client: GupsClient, project: string) {
  const reply = await read(client, { type: "project_script", project });
  if (reply.type !== "project_script") throw new Error("Expected project settle state");
  return reply.settle ?? null;
}

/** The environment list's settle consent (without its command) and the settings document
 * revision it pairs with. It needs no project. A caller whose settings document is at another
 * revision reads again before deciding. */
export async function readEnvironmentSettle(client: GupsClient) {
  const reply = await read(client, { type: "environment_scope" });
  if (reply.type !== "environment_scope") throw new Error("Expected environment settle state");
  return reply.settle;
}

/** What the daemon recorded for a grant id, or `null` when it never decided it. */
export async function readSettleGrantOutcome(client: GupsClient, grant: string) {
  const reply = await read(client, { type: "grant_outcome", grant });
  if (reply.type !== "grant_outcome") throw new Error("Expected settle grant outcome");
  return reply.decided ?? null;
}

/** The settle role a settings list holds, as the daemon reads it: the first script with
 * `runOnSettle: true`, by id and command, or `null` (also when that script lacks either). */
export function settleHolder(list: unknown): { script_id: string; command: string } | null {
  if (!Array.isArray(list)) return null;
  const script: unknown = list.find(item => typeof item === "object" && item !== null && (item as { runOnSettle?: unknown }).runOnSettle === true);
  if (typeof script !== "object" || script === null) return null;
  const { id, command } = script as { id?: unknown; command?: unknown };
  return typeof id === "string" && typeof command === "string" ? { script_id: id, command } : null;
}

/** Whether two settle scopes are the same list. */
export function sameSettleScope(a: SettleScope, b: SettleScope): boolean {
  if (a === "environment" || b === "environment") return a === b;
  if ("project" in a) return "project" in b && a.project === b.project;
  return "stored" in b && a.stored === b.stored;
}

/** The consent an intent for `scope` must name as `expected`, built from the list the caller
 * read for that scope and the consents read from the daemon (which carry no command): `null`
 * when the scope has none. `refresh` when the list no longer holds that consent's script (for a
 * settings scope, as its settle role), so the caller reads again instead of deciding. */
export function expectedSettleConsent(
  scope: SettleScope,
  list: unknown,
  consents: readonly SettleEntry[],
): { expected: SettleConsent | null } | { refresh: true } {
  const entry = consents.find(consent => sameSettleScope(consent.scope, scope));
  if (!entry) return { expected: null };
  let command: unknown;
  if (scope !== "environment" && "stored" in scope) {
    const script: unknown = Array.isArray(list) ? list.find(item => typeof item === "object" && item !== null && (item as { id?: unknown }).id === entry.script_id) : undefined;
    command = typeof script === "object" && script !== null ? (script as { command?: unknown }).command : undefined;
  } else {
    const holder = settleHolder(list);
    command = holder?.script_id === entry.script_id ? holder.command : undefined;
  }
  if (typeof command !== "string") return { refresh: true };
  return { expected: { grant: entry.grant, script_id: entry.script_id, command } };
}

/** A settle decision sent and not yet known, as a caller keeps it before sending: where, and
 * which grant. It holds nothing that could be replayed. */
export interface SettlePendingGrant {
  environment: string;
  store_epoch: string;
  scope: SettleScope;
  grant: string;
}

/** What became of a pending grant, read once and never resent:
 * - `decided`: recorded for this pending grant's exact scope in the store it was sent to. It is
 *   history: a later decision may have changed the consent, so read the current state next.
 * - `store_changed`: the store was replaced since it was sent. What it recorded, if anything,
 *   is history from before that and is never taken for a current decision: refresh.
 * - `scope_mismatch`: the record is for another scope, so it is not this decision: refresh.
 * - `unrecorded`: no record, which proves nothing either way.
 * A denied read is raised as the daemon's error. A pending grant from another environment is
 * refused unsent. */
export async function resolveSettlePendingGrant(client: GupsClient, pending: SettlePendingGrant) {
  // Snapshot every identifier before anything is sent: a caller changing `pending`, or its
  // scope's nested id, while the read is in flight cannot change what the record is
  // attributed to.
  const { environment, store_epoch, grant } = pending;
  const scope: SettleScope = pending.scope === "environment" ? "environment"
    : "project" in pending.scope ? { project: pending.scope.project } : { stored: pending.scope.stored };
  if (environment !== client.welcome.environment) {
    throw new RequestNotSentError("This pending settle grant belongs to another environment");
  }
  const recorded = await readSettleGrantOutcome(client, grant);
  if (store_epoch !== client.welcome.store_epoch) return { state: "store_changed" as const, recorded };
  if (!recorded) return { state: "unrecorded" as const };
  if (!sameSettleScope(recorded.scope, scope)) return { state: "scope_mismatch" as const };
  return { state: "decided" as const, decided: { outcome: recorded.outcome, revision: recorded.revision } };
}
