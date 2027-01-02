import { sha256Hex } from "./sha256";
import { ConnectionFatalError, RemoteError, RequestNotSentError, type GupsClient } from "./client-core";
import type {
  WorkflowAction, WorkflowMutation, WorkflowReceipt, WorkflowReply, WorkflowRequest, WorkflowSummary,
} from "./generated/protocol";
import { canonicalUuid, randomUuid } from "./uuid";

type Params<K extends WorkflowRequest["type"]> = Omit<Extract<WorkflowRequest, { type: K }>, "type">;

async function query<K extends WorkflowReply["type"]>(
  client: GupsClient, request: WorkflowRequest, kind: K, signal?: AbortSignal,
) {
  const reply = await client.call({ type: "workflows", request }, signal);
  if (reply.type !== "workflows" || reply.reply.type !== kind) throw new Error("Unexpected workflow reply");
  return reply.reply as Extract<WorkflowReply, { type: K }>;
}

export async function workflowIndex(
  client: GupsClient, params: Partial<Params<"index">> = {}, signal?: AbortSignal,
) {
  return (await query(client, { filter: "all", limit: 50, ...params, type: "index" }, "index", signal)).page;
}

/** Read a snapshot of named keys or one page of a literal prefix in this project. */
export async function workflowStore(client: GupsClient, params: Params<"store">, signal?: AbortSignal) {
  return (await query(client, { ...params, type: "store" }, "store", signal)).page;
}

export function workflowSignals(
  client: GupsClient, params: Partial<Params<"signals">> & { project: string }, signal?: AbortSignal,
) {
  return query(client, { limit: 50, pending_only: false, ...params, type: "signals" }, "signals", signal);
}

export async function workflowDefinition(client: GupsClient, params: Params<"definition">, signal?: AbortSignal) {
  return (await query(client, { ...params, type: "definition" }, "definition", signal)).definition ?? null;
}

export function workflowDetail(client: GupsClient, params: Params<"run">, signal?: AbortSignal) {
  return query(client, { ...params, type: "run" }, "detail", signal);
}

export async function waitForWorkflowChange(client: GupsClient, params: Params<"observe">, signal?: AbortSignal) {
  return (await query(client, { ...params, type: "observe" }, "observed", signal)).revision;
}

/** Safe to persist before dispatch. Never includes source, user input, or decisions. */
export interface PendingWorkflowChange {
  readonly environment: string;
  readonly store_epoch: string;
  readonly id: string;
  readonly digest: string;
  readonly project?: string;
  readonly operation: WorkflowAction["type"];
  readonly run?: string;
  readonly signal?: string;
  readonly expected_revision?: number;
}
export interface PreparedWorkflowChange {
  readonly pending: PendingWorkflowChange;
  readonly mutation: WorkflowMutation;
}
export type WorkflowSubmission =
  | { state: "recorded"; receipt: WorkflowReceipt }
  | { state: "refused" | "uncertain"; error: string };

// serde_json sorts object keys by UTF-8 bytes (Unicode scalar order). Building
// an intermediate JS object would reorder numeric property names a second time.
function compareKeys(a: string, b: string) {
  const right = b[Symbol.iterator]();
  for (const point of a) {
    const next = right.next();
    if (next.done) return 1;
    if (point !== next.value) return point.codePointAt(0)! - next.value.codePointAt(0)!;
  }
  return right.next().done ? 0 : -1;
}

function canonical(value: unknown): string {
  // serde_json uses exponent notation one decimal place sooner than JS.
  if (typeof value === "number" && value !== 0 && Math.abs(value) < 1e-5) return value.toExponential();
  if (!value || typeof value !== "object") return JSON.stringify(value ?? null);
  Object.freeze(value);
  if (Array.isArray(value)) return "[" + Array.from(value, canonical).join(",") + "]";
  const fields = Object.entries(value).filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => compareKeys(a, b))
    .map(([k, v]) => JSON.stringify(k) + ":" + canonical(v));
  return "{" + fields.join(",") + "}";
}

export async function prepareWorkflowChange(
  client: GupsClient, input: WorkflowAction, command: string = randomUuid(),
): Promise<PreparedWorkflowChange> {
  const action = structuredClone(input);
  const id = canonicalUuid(command);
  const { environment, store_epoch } = client.welcome;
  if ("project" in action) action.project = canonicalUuid(action.project);
  if ("run" in action) action.run = canonicalUuid(action.run);
  if ("token" in action) action.token = canonicalUuid(action.token);
  if (action.type === "write_store") {
    const { expected_revision: revision } = action.write;
    if (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 0)) {
      throw new RequestNotSentError("Use the revision from the workflow store");
    }
  }
  if (action.type === "send_signal") {
    const { message } = action;
    if (message.key == null) delete message.key;
    if (message.ttl_ms == null) delete message.ttl_ms;
    const { address } = message;
    if (address.type === "wait") address.run = canonicalUuid(address.run);
    if (address.type === "all" && address.workflow == null) delete address.workflow;
  }
  if (action.type === "withdraw_signal") action.signal = canonicalUuid(action.signal);
  if (action.type === "save_program") {
    const module = action.module;
    if (module.every_ms == null) delete module.every_ms;
    if (module.concurrency == null) delete module.concurrency;
    if (module.pool == null) delete module.pool;
  }
  if (action.type === "trigger") {
    const { change } = action;
    if (change.type === "daily") change.schedule ??= null;
    if (change.type === "webhook") change.digest ??= null;
    if ("query" in change && change.query == null) delete change.query;
  }
  if (action.type === "start") {
    if (action.version == null) delete action.version;
    if (action.thread == null) delete action.thread;
    else action.thread = canonicalUuid(action.thread);
  }
  const mutation = { id, store_epoch, action };
  const bytes = new TextEncoder().encode(canonical(mutation));
  const digest = await sha256Hex(bytes);
  const pending = Object.freeze({
    id, environment, store_epoch, digest, operation: action.type,
    ...("project" in action && { project: action.project }),
    ...("run" in action && { run: action.run }),
    ...(action.type === "withdraw_signal" && { signal: action.signal }),
    ...(action.type === "write_store" && action.write.expected_revision !== undefined &&
      { expected_revision: action.write.expected_revision }),
  });
  return Object.freeze({ mutation, pending });
}

function checkScope(client: GupsClient, pending: PendingWorkflowChange) {
  if (pending.environment !== client.welcome.environment || pending.store_epoch !== client.welcome.store_epoch) {
    throw new RequestNotSentError("The workflow environment or store changed");
  }
}

function checkReceipt(receipt: WorkflowReceipt, pending: PendingWorkflowChange) {
  const signal = pending.operation === "send_signal" || pending.operation === "withdraw_signal";
  if (receipt.id !== pending.id || receipt.digest !== pending.digest ||
    (receipt.rejection != null ? receipt.signal != null || receipt.run != null : (
      (pending.operation === "start" ? !receipt.run : receipt.run != pending.run) ||
      signal !== !!receipt.signal ||
      (pending.operation === "write_store" && (!Number.isSafeInteger(receipt.revision) || receipt.revision < 1 ||
        (pending.expected_revision !== undefined && receipt.revision !== pending.expected_revision + 1))) ||
      (pending.operation === "send_signal" && receipt.signal?.sender != null) ||
      (pending.operation === "withdraw_signal" &&
        (receipt.signal?.id !== pending.signal || receipt.signal?.state !== "withdrawn"))
    ))) {
    throw new Error("Mismatched workflow receipt");
  }
  return receipt;
}

/** Dispatch once. On uncertainty keep the pending handle and look up its receipt. */
export async function sendWorkflowChange(
  client: GupsClient, { pending, mutation }: PreparedWorkflowChange,
): Promise<WorkflowSubmission> {
  try {
    checkScope(client, pending);
    const { receipt } = await query(client, { type: "apply", mutation }, "receipt");
    if (!receipt) throw new Error("Missing workflow receipt");
    return { state: "recorded", receipt: checkReceipt(receipt, pending) };
  } catch (e) {
    const refused = e instanceof RequestNotSentError || (e instanceof RemoteError && !(e instanceof ConnectionFatalError)
      && !["outcome_unknown", "internal", "protocol"].includes(e.detail.code));
    return { state: refused ? "refused" : "uncertain", error: e instanceof Error ? e.message : String(e) };
  }
}

/** A missing receipt is unresolved. Lookup never resubmits the original action. */
export async function workflowReceipt(client: GupsClient, pending: PendingWorkflowChange, signal?: AbortSignal) {
  checkScope(client, pending);
  const { project, id, digest, store_epoch } = pending;
  const { receipt } = await query(client, {
    type: "receipt", id, digest, store_epoch, ...(project && { project }),
  }, "receipt", signal);
  return receipt ? checkReceipt(receipt, pending) : null;
}

type WebhookVersion = Pick<WorkflowSummary, "project" | "name" | "active_version" | "draft_version" | "revision">;

export function workflowWebhookPath({ project, name, active_version: version }: Pick<WebhookVersion, "project" | "name" | "active_version">) {
  if (!version || !Number.isSafeInteger(version) || version < 1 || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79}$/.test(name)) {
    throw new RequestNotSentError("A webhook needs an active workflow");
  }
  return "/api/web/workflows/" + canonicalUuid(project) + "/" + name + "/" + version;
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, x => x.toString(16).padStart(2, "0")).join("");
}

async function webhookKey(prefix: "gups_wh_" | "gups_sh_") {
  const key = prefix + hex(crypto.getRandomValues(new Uint8Array(32)));
  return { key, digest: await sha256Hex(new TextEncoder().encode(key)) };
}

export function scheduleWebhookPath(schedule: string) {
  return "/api/web/schedules/" + canonicalUuid(schedule);
}

/** Keep the key with the sender. Only trigger belongs in a schedule draft. */
export async function createScheduleWebhook() {
  const { key, digest } = await webhookKey("gups_sh_");
  return { key, trigger: { kind: "webhook" as const, digest } };
}

/** Save the key privately before submitting just the action. Rotation replaces the previous key. */
export async function createWorkflowWebhook(definition: WebhookVersion) {
  const { project, name, revision, active_version, draft_version } = definition;
  const path = workflowWebhookPath(definition);
  if (active_version !== draft_version) throw new RequestNotSentError("Activate the draft before creating a webhook");
  const { key, digest } = await webhookKey("gups_wh_");
  const action = {
    type: "trigger", project: canonicalUuid(project), name, expected_revision: revision,
    change: { type: "webhook", digest },
  } satisfies WorkflowAction;
  return { path, key, action };
}
