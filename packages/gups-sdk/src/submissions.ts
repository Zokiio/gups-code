import { TURN_RECEIPTS_FEATURE, TURN_RECEIPTS_MINOR } from "./generated/version";
import { ConnectionFatalError, RemoteError, RequestNotSentError, type GupsClient } from "./client-core";
import type { ApiError, Command, CommandEnvelope, Cursor, Receipt, Welcome } from "./generated/protocol";
import { queueActionReceipt } from "./queue-actions";

/**
 * The outcome of one submit, never collapsed to success or failure. Keep `envelope`: it is the
 * exact command, and the only way to reconcile an uncertain one.
 *
 * - `receipted`: gupd answered with a receipt; its outcome is accepted or rejected.
 * - `refused`: gupd answered this call with an error instead of a receipt, or the SDK refused it
 *   before sending.
 * - `uncertain`: no answer arrived (connection lost, client closed). The command may or may not
 *   have been admitted; {@link submissionReceipt} asks. It is never resent.
 */
export type Submitted =
  | { state: "receipted"; envelope: CommandEnvelope; receipt: Receipt }
  | { state: "refused"; envelope: CommandEnvelope; error: ApiError }
  | { state: "uncertain"; envelope: CommandEnvelope; error: string };

export interface SubmitOptions {
  /** True only for a newly allocated command ID, never a repeat or a recovered envelope. */
  initialAttempt?: boolean;
  /**
   * Whether `client` is still the connection the caller submits on. An error answer is a refusal
   * only while this holds; an outcome_unknown answer can never establish refusal. A connection-wide
   * fatal frame is never a refusal.
   */
  current?: () => boolean;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Freezes every object under `value`, frozen ones included: a frozen envelope may hold a mutable command. */
function freeze<T>(value: T, seen = new WeakSet<object>()): T {
  if (value && typeof value === "object" && !seen.has(value)) {
    seen.add(value);
    Object.freeze(value);
    for (const v of Object.values(value)) freeze(v, seen);
  }
  return value;
}

/**
 * Classifies a submit that threw: gupd's error answer to this call on a connection still current is
 * a refusal; anything else (a fatal frame, a closed connection, a lost reply) leaves the command
 * uncertain.
 */
export function failedSubmission(envelope: CommandEnvelope, error: unknown, current = true): Exclude<Submitted, { state: "receipted" }> {
  if (error instanceof RemoteError && !(error instanceof ConnectionFatalError) && current && error.detail.code !== "outcome_unknown") {
    return { state: "refused", envelope, error: error.detail };
  }
  return { state: "uncertain", envelope, error: message(error) };
}

/**
 * Submits an exact envelope once, freezing it first so the reconciliation that may follow reads the
 * same payload, and classifies the answer; see {@link Submitted}. A child approval for the session
 * and a background Stop go through their typed calls.
 */
export async function submitEnvelope(client: GupsClient, envelope: CommandEnvelope, options: SubmitOptions = {}): Promise<Submitted> {
  freeze(envelope);
  try {
    const { command } = envelope;
    if (command.type === "answer_child_approval" && command.decision === "accept_for_session") {
      const receipt = await client.allowChildApprovalForSession(envelope.id, command.target);
      return { state: "receipted", envelope, receipt };
    }
    if (command.type === "background" && command.request.kind === "stop_owners") {
      const receipt = await client.stopBackgroundWork(envelope.id, command.operation, command.request.observed);
      return { state: "receipted", envelope, receipt };
    }
    const reply = await client.call({ type: "submit", command: envelope });
    if (reply.type !== "submitted") return { state: "uncertain", envelope, error: `unexpected ${reply.type} reply to submit` };
    return { state: "receipted", envelope, receipt: reply.receipt };
  } catch (error) {
    // Only the original request's preflight proves non-delivery. A failed receipt read cannot.
    if (options.initialAttempt && error instanceof RequestNotSentError) {
      return { state: "refused", envelope, error: { code: "invalid", message: error.message } };
    }
    return failedSubmission(envelope, error, options.current?.() ?? true);
  }
}

/** The environment and store a command was submitted to: the submitting connection's welcome. */
export interface StoreScope {
  environment: string;
  store: string;
}

export const storeScope = (welcome: Pick<Welcome, "environment" | "store_epoch">): StoreScope =>
  ({ environment: welcome.environment, store: welcome.store_epoch });

/**
 * A receipt lookup on a connection to another environment or store epoch, refused before it was
 * sent: that store never saw the command, so its answer would say nothing about it. The command
 * stays uncertain.
 */
export class StoreChangedError extends Error {
  constructor(readonly expected: StoreScope, readonly actual: StoreScope) {
    super("The daemon's store changed; the command's receipt cannot be read here.");
  }
}

/** The commands gupd's turn receipt (`tr`) reads by their exact payload, checked against the stored digest. */
const turnReceipted = (command: Command) =>
  ((command.type === "enqueue_turn" || command.type === "enqueue_file_context") && command.expected_binding != null) ||
  command.type === "send_turn" || command.type === "send" || command.type === "send_with_checkpoint" || command.type === "send_file_context" ||
  command.type === "send_provider_turn" || command.type === "send_content_turn" || command.type === "recover_content_goal" ||
  command.type === "continue_run" || (command.type === "steer" && command.context != null) ||
  command.type === "dismiss_question" || (command.type === "answer_question" && command.message_turn != null);

/**
 * The receipt gupd keeps for `envelope`, or null if it never admitted it. A read, never a resend.
 * Turns, continuations, steering with context, queue actions, history forks, provider actions, switches and policy changes use their
 * exact payload, so a reused id with another payload is not mistaken for this command; a turn on a
 * connection without `turns.receipts.v1` throws gupd's missing-feature refusal instead of reading by
 * id. Anything else is read by its id. With `scope`, a connection to another store throws
 * {@link StoreChangedError} without asking.
 */
export async function submissionReceipt(client: GupsClient, envelope: CommandEnvelope, scope?: StoreScope): Promise<Receipt | null> {
  if (scope !== undefined && !sameStore(client.welcome, scope)) throw new StoreChangedError(scope, storeScope(client.welcome));
  const command = envelope.command;
  if (command.type === "start_queued_turn" || command.type === "promote_queued_turn" || command.type === "restart_turn" || command.type === "acknowledge_restart_cleanup") {
    return (await queueActionReceipt(client, { id: envelope.id, command })) ?? null;
  }
  if (command.type === "provider_action") {
    const { action } = command.plan;
    const interactive = (action.kind === "mcp_call" || action.kind === "set_app_context" || action.kind === "upload_feedback")
      && action.request != null;
    const reply = interactive
      ? await client.call({ type: "provider_interactive_read", request: { kind: "receipt", command: envelope } })
      : await client.call({ type: "provider_action_receipt", command: envelope });
    if (reply.type !== "receipt") throw new Error(`expected a receipt reply, got ${reply.type}`);
    return reply.receipt ?? null;
  }
  if (command.type === "fork_thread") {
    const reply = await client.call({ type: "history_receipt", command: envelope });
    if (reply.type !== "receipt") throw new Error(`expected a receipt reply, got ${reply.type}`);
    return reply.receipt ?? null;
  }
  if (command.type === "switch_provider" || command.type === "set_runtime_policy") {
    const reply = await client.call({
      type: command.type === "switch_provider" ? "provider_selection_receipt" : "policy_receipt",
      command: envelope,
    });
    if (reply.type !== "receipt") throw new Error(`expected a receipt reply, got ${reply.type}`);
    return reply.receipt ?? null;
  }
  const exact = turnReceipted(command);
  if (exact && !client.turnReceiptsNegotiated()) {
    throw new RemoteError({ code: "invalid", message: `Turn receipts require ${TURN_RECEIPTS_FEATURE}`, missing_feature: { feature: TURN_RECEIPTS_FEATURE, required_minor: TURN_RECEIPTS_MINOR } });
  }
  const reply = exact
    ? await client.call({ type: "tr", e: [envelope.id, command] })
    : await client.call({ type: "receipt", command: envelope.id });
  if (reply.type !== "receipt") throw new Error(`expected a receipt reply, got ${reply.type}`);
  return reply.receipt ?? null;
}

/**
 * An uncertain submission read back once through `lookup`, never resent: receipted when gupd kept
 * a receipt, still uncertain when it has none or the read fails. Other states pass through.
 */
export async function readBackSubmission(submitted: Submitted, lookup: (envelope: CommandEnvelope) => Promise<Receipt | null>): Promise<Submitted> {
  if (submitted.state !== "uncertain") return submitted;
  const receipt = await lookup(submitted.envelope).catch(() => null);
  return receipt === null ? submitted : { state: "receipted", envelope: submitted.envelope, receipt };
}

/**
 * Whether `welcome` names the environment and store a command was built for. A receipt lives in one
 * store; another store epoch is a new store that never saw the command, so a lookup there says
 * nothing about it.
 */
export const sameStore = (welcome: Pick<Welcome, "environment" | "store_epoch">, scope: StoreScope) =>
  welcome.environment === scope.environment && welcome.store_epoch === scope.store;

/**
 * Whether a watch at `at` has caught up with a receipt's cursor: it has reached the receipt's
 * sequence, or it names another store epoch, whose Reset is all there is to wait for.
 */
export const caughtUpWith = (receipt: Cursor, at: Cursor | null) =>
  at !== null && (at.store_epoch !== receipt.store_epoch || at.sequence >= receipt.sequence);
