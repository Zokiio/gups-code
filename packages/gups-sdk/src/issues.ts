import { ISSUES_FEATURE, ISSUES_GIT_HOSTS_FEATURE, ISSUES_JIRA_FEATURE, ISSUES_STANDALONE_FEATURE, ISSUE_WRITES_FEATURE } from "./generated/version";
import { ConnectionFatalError, RemoteError, type GupsClient, type Subscription } from "./client-core";
import type {
  ApiError,
  CommandEnvelope,
  IssueCandidatesInput,
  IssueCommentInput,
  IssueCommentsInput,
  IssueCreateInput,
  IssueReactionInput,
  IssueSetStateInput,
  IssueUpdateInput,
  IssueListInput,
  IssueRef,
  IssueScopeRef,
  IssueTrackerBindProjectInput,
  IssueTrackerConnectInput,
  IssueTrackerConnection,
  IssueTrackerProjectBinding,
  IssueTrackerSummary,
  IssueUnavailable,
  MissingFeature,
  ThreadIssueKey,
  ThreadIssueSyncEvent,
  WorkspaceCall,
} from "./generated/protocol";

export type IssueCallFailure =
  | { kind: "not-negotiated"; feature: MissingFeature }
  | { kind: "unavailable"; reason: IssueUnavailable }
  | { kind: "refused"; code: Exclude<ApiError["code"], "outcome_unknown"> }
  | { kind: "uncertain" }
  | { kind: "failed" };

/** Classify unanswered calls separately from the daemon's typed refusals. */
export function classifyIssueCallFailure(error: unknown): IssueCallFailure {
  if (!(error instanceof RemoteError) || error instanceof ConnectionFatalError) return { kind: "failed" };
  const { missing_feature: feature, issue_unavailable: reason, code } = error.detail;
  if (feature && [ISSUES_FEATURE, ISSUE_WRITES_FEATURE, ISSUES_STANDALONE_FEATURE, ISSUES_GIT_HOSTS_FEATURE, ISSUES_JIRA_FEATURE].includes(feature.feature)) {
    return { kind: "not-negotiated", feature };
  }
  if (reason) return { kind: "unavailable", reason };
  if (code === "outcome_unknown") return { kind: "uncertain" };
  return { kind: "refused", code };
}

async function read(client: GupsClient, call: WorkspaceCall) {
  const response = await client.call({ type: "workspace", call });
  if (response.type !== "workspace" || response.reply.type !== call.type) {
    throw new Error(`Expected ${call.type} reply`);
  }
  return response.reply;
}

export async function issueList(client: GupsClient, input: IssueListInput) {
  const reply = await read(client, { type: "issue_list", input });
  if (reply.type !== "issue_list") throw new Error("Expected issue list");
  return reply.result;
}

/** Take one tracker's continuation cursors, preserving the daemon's keys verbatim. */
export function issueCursorsForTracker(
  cursors: Readonly<Record<string, string>>,
  { tracker, host }: Pick<IssueTrackerSummary, "tracker" | "host">,
): Record<string, string> {
  const prefix = tracker === "linear" && host === "linear.app" ? "linear:"
    : tracker === "github" ? `${host} `
    : `${tracker}:${host}:`;
  return Object.fromEntries(Object.entries(cursors).filter(([key]) => key.startsWith(prefix)));
}

export async function issueDetail(client: GupsClient, input: IssueRef) {
  const reply = await read(client, { type: "issue_detail", input });
  if (reply.type !== "issue_detail") throw new Error("Expected issue detail");
  return reply.detail;
}

export async function issueComments(client: GupsClient, input: IssueCommentsInput) {
  const reply = await read(client, { type: "issue_comments", input });
  if (reply.type !== "issue_comments") throw new Error("Expected issue comments");
  return reply.page;
}

export async function issueTemplates(client: GupsClient, input: IssueScopeRef) {
  const reply = await read(client, { type: "issue_templates", input });
  if (reply.type !== "issue_templates") throw new Error("Expected issue templates");
  return reply.templates;
}

export async function issueCandidates(client: GupsClient, input: IssueCandidatesInput) {
  const reply = await read(client, { type: "issue_candidates", input });
  if (reply.type !== "issue_candidates") throw new Error("Expected issue candidates");
  return reply.candidates;
}

export async function issueLinkedThreads(client: GupsClient, issue: ThreadIssueKey) {
  const reply = await read(client, { type: "issue_linked_threads", issue });
  if (reply.type !== "issue_linked_threads") throw new Error("Expected linked threads");
  return reply.threads;
}

export interface IssueTrackerAccounts {
  trackers: IssueTrackerConnection[];
  bindings: Record<string, IssueTrackerProjectBinding>;
  accounts?: IssueTrackerConnection[];
  accountBindings?: Record<string, IssueTrackerProjectBinding>;
}

/** Added accounts and their bindings are absent from legacy peers. */
export async function issueTrackersList(client: GupsClient): Promise<IssueTrackerAccounts> {
  const reply = await read(client, { type: "issue_trackers_list" });
  if (reply.type !== "issue_trackers_list") throw new Error("Expected issue trackers");
  return {
    trackers: reply.trackers,
    bindings: reply.bindings,
    ...(reply.accounts == null ? {} : { accounts: reply.accounts }),
    ...(reply.account_bindings == null ? {} : { accountBindings: reply.account_bindings }),
  };
}

/** Add or replace a credential. A null token disconnects the named or default account. */
export async function issueTrackersConnect(client: GupsClient, input: IssueTrackerConnectInput): Promise<IssueTrackerConnection> {
  const reply = await read(client, { type: "issue_trackers_connect", input });
  if (reply.type !== "issue_trackers_connect") throw new Error("Expected issue tracker connection");
  return reply.connection;
}

/** Bind a project's teams, or clear a binding by passing null and its account ID. */
export async function issueTrackersBindProject(client: GupsClient, input: IssueTrackerBindProjectInput): Promise<void> {
  await read(client, { type: "issue_trackers_bind_project", input });
}

export class ThreadIssueSyncWatch implements AsyncIterableIterator<ThreadIssueSyncEvent> {
  constructor(private readonly subscription: Subscription) {}

  [Symbol.asyncIterator]() { return this; }

  async next(): Promise<IteratorResult<ThreadIssueSyncEvent>> {
    const item = await this.subscription.next();
    if (item.done) return { value: undefined, done: true };
    if (item.value.frame !== "thread_issue_sync_item") {
      await this.cancel();
      throw new Error("Expected thread issue sync event");
    }
    return { value: item.value.body.event, done: false };
  }

  cancel() { return this.subscription.cancel(); }

  async return(): Promise<IteratorResult<ThreadIssueSyncEvent>> {
    await this.cancel();
    return { value: undefined, done: true };
  }
}

/** Follow linked issue changes on this connection. */
export function watchThreadIssueSync(client: GupsClient) {
  return new ThreadIssueSyncWatch(client.stream({ type: "workspace", call: { type: "watch_thread_issue_sync" } }));
}

type IssueCommand<T extends CommandEnvelope["command"]["type"]> =
  Omit<Extract<CommandEnvelope["command"], { type: T }>, "type">;

export async function linkThreadIssue(client: GupsClient, id: CommandEnvelope["id"], input: IssueCommand<"link_thread_issue">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "link_thread_issue" } } });
  if (reply.type !== "submitted") throw new Error("Expected issue link receipt");
  return reply.receipt;
}

export async function unlinkThreadIssue(client: GupsClient, id: CommandEnvelope["id"], input: IssueCommand<"unlink_thread_issue">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "unlink_thread_issue" } } });
  if (reply.type !== "submitted") throw new Error("Expected issue unlink receipt");
  return reply.receipt;
}

type IssueWriteCall = Extract<WorkspaceCall, {
  type: "issue_create" | "issue_comment" | "issue_update" | "issue_set_state" | "issue_react";
}>;

async function write(client: GupsClient, call: IssueWriteCall) {
  const response = await client.call({ type: "workspace", call });
  if (response.type !== "workspace" || response.reply.type !== "issue_write" ||
      response.reply.receipt.id !== call.id) {
    throw new Error("Expected issue write receipt");
  }
  return response.reply.receipt;
}

export function issueCreate(client: GupsClient, id: CommandEnvelope["id"], input: IssueCreateInput) {
  return write(client, { type: "issue_create", id, input });
}

export function issueComment(client: GupsClient, id: CommandEnvelope["id"], input: IssueCommentInput) {
  return write(client, { type: "issue_comment", id, input });
}

export function issueUpdate(client: GupsClient, id: CommandEnvelope["id"], input: IssueUpdateInput) {
  return write(client, { type: "issue_update", id, input });
}

export function issueSetState(client: GupsClient, id: CommandEnvelope["id"], input: IssueSetStateInput) {
  return write(client, { type: "issue_set_state", id, input });
}

export function issueReact(client: GupsClient, id: CommandEnvelope["id"], input: IssueReactionInput) {
  return write(client, { type: "issue_react", id, input });
}

/** Reconcile a lost reply using the original write ID. This call never sends a tracker mutation. */
export async function issueWriteReceipt(client: GupsClient, project: IssueScopeRef["projectId"], id: CommandEnvelope["id"]) {
  const reply = await read(client, { type: "issue_write_receipt", project, id });
  if (reply.type !== "issue_write_receipt" || (reply.receipt && reply.receipt.id !== id)) {
    throw new Error("Expected issue write receipt lookup");
  }
  return reply.receipt ?? null;
}
