import { PULL_REQUEST_LIFECYCLE_FEATURE, PULL_REQUEST_LIFECYCLE_MINOR } from "./generated/version";
import { type GupsClient, RemoteError } from "./client-core";
import type { CommandEnvelope, PullRequestRoutingIdentity, ReviewCommentContext, WorkspaceCall } from "./generated/protocol";

type PullRequestRead<T extends WorkspaceCall["type"]> = Omit<Extract<WorkspaceCall, { type: T }>, "type">;
type PullRequestCommand<T extends CommandEnvelope["command"]["type"]> = Omit<Extract<CommandEnvelope["command"], { type: T }>, "type">;

export async function pullRequestRouting(client: GupsClient, input: PullRequestRead<"pull_request_routing">, signal?: AbortSignal): Promise<PullRequestRoutingIdentity> {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_routing" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_routing_identity") throw new Error("Expected pull request routing identity");
  return reply.reply.identity;
}

export async function pullRequestRoutingIdentity(client: GupsClient, input: PullRequestRead<"pull_request_routing_identity">, signal?: AbortSignal): Promise<PullRequestRoutingIdentity> {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_routing_identity" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_routing_identity") throw new Error("Expected pull request routing identity");
  return reply.reply.identity;
}

export async function reportPullRequestState(client: GupsClient, input: PullRequestRead<"report_pull_request_state">, signal?: AbortSignal): Promise<void> {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "report_pull_request_state" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_state_reported") throw new Error("Expected pull request state reported");
}

export async function listPullRequests(client: GupsClient, input: Omit<PullRequestRead<"pull_request_list">, "cursor">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_list" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_list") throw new Error("Expected pull request list");
  return reply.reply.items;
}

export async function pullRequestDetail(client: GupsClient, input: Omit<PullRequestRead<"pull_request_detail">, "comments_after">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_detail" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_detail") throw new Error("Expected pull request detail");
  return reply.reply.detail;
}

export async function pullRequestReviewGuide(client: GupsClient, input: PullRequestRead<"pull_request_review_guide">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_review_guide" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_review_guide") throw new Error("Expected pull request review guide");
  return reply.reply.result;
}

/** After a lost reply, read the guide and run before offering another generation request. */
export async function generatePullRequestReviewGuide(client: GupsClient, input: PullRequestRead<"generate_pull_request_review_guide">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "generate_pull_request_review_guide" } });
  if (reply.type !== "workspace" || reply.reply.type !== "generate_pull_request_review_guide") throw new Error("Expected pull request review guide generation result");
  return reply.reply.result;
}

/** Continue from detail.next_comments_cursor or a page's next_cursor for the same pull request. */
export async function pullRequestConversationComments(client: GupsClient, input: Omit<PullRequestRead<"pull_request_detail">, "comments_after"> & { comments_after: string }, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_detail" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_conversation_comments") throw new Error("Expected pull request conversation comments");
  return reply.reply.result;
}

export async function pullRequestLinks(client: GupsClient, input: PullRequestRead<"pull_request_links">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_links" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_links") throw new Error("Expected pull request links");
  return reply.reply.links;
}

export async function pullRequestManagementOperation(client: GupsClient, input: PullRequestRead<"pull_request_management_operation">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_management_operation" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_management_operation") throw new Error("Expected pull request operation");
  return reply.reply.operation;
}

export async function attachPullRequest(client: GupsClient, id: CommandEnvelope["id"], input: PullRequestCommand<"attach_pull_request">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "attach_pull_request" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request attachment receipt");
  return reply.receipt;
}

type MergeCommand = PullRequestCommand<"merge_pull_request">;
type MergeRequestWithHeadSha = Omit<MergeCommand["request"], "expected_head"> & { expectedHeadSha: string };
type MergePullRequestInput = Omit<MergeCommand, "request"> & {
  request: MergeCommand["request"] | MergeRequestWithHeadSha;
};

function mergeRequestFromHeadSha({ expectedHeadSha, ...request }: MergeRequestWithHeadSha): MergeCommand["request"] {
  return { ...request, expected_head: expectedHeadSha.trim() };
}

/** Journal this command before sending it. After a lost reply, read its receipt and operation. */
export async function mergePullRequest(client: GupsClient, id: CommandEnvelope["id"], input: MergePullRequestInput) {
  const { request } = input;
  const wireRequest = "expectedHeadSha" in request
    ? mergeRequestFromHeadSha(request)
    : request;
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, request: wireRequest, type: "merge_pull_request" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request merge receipt");
  return reply.receipt;
}

/** Pass next_cursor back with the same project and filter to continue. */
export async function pullRequestListPage(client: GupsClient, input: PullRequestRead<"pull_request_list">) {
  if (!client.pullRequestLifecycleNegotiated()) {
    throw new RemoteError({
      code: "invalid", message: "Pull request lifecycle was not negotiated",
      missing_feature: { feature: PULL_REQUEST_LIFECYCLE_FEATURE, required_minor: PULL_REQUEST_LIFECYCLE_MINOR },
    });
  }
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_list" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_list") throw new Error("Expected pull request list page");
  return { items: reply.reply.items, next_cursor: reply.reply.next_cursor ?? null, truncated: reply.reply.truncated ?? false };
}

export async function pullRequestViewer(client: GupsClient, input: PullRequestRead<"pull_request_viewer">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_viewer" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_viewer") throw new Error("Expected pull request viewer");
  return reply.reply.viewer;
}

export async function unlinkPullRequest(client: GupsClient, id: CommandEnvelope["id"], input: PullRequestCommand<"unlink_pull_request">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "unlink_pull_request" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request unlink receipt");
  return reply.receipt;
}

/** Journal before submitting and read the receipt and operation after a lost reply. */
export async function changePullRequest(client: GupsClient, id: CommandEnvelope["id"], input: PullRequestCommand<"change_pull_request">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "change_pull_request" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request change receipt");
  return reply.receipt;
}

/** Submit only after the user has checked the current state on GitHub. */
export async function clearPullRequestClaim(client: GupsClient, id: CommandEnvelope["id"], input: PullRequestCommand<"clear_pull_request_claim">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "clear_pull_request_claim" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request claim release receipt");
  return reply.receipt;
}

export async function listPullRequestCommits(client: GupsClient, input: PullRequestRead<"pull_request_commits">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_commits" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_commits") throw new Error("Expected pull request commits");
  return reply.reply.result;
}

export async function pullRequestChangeBreakdown(client: GupsClient, input: PullRequestRead<"pull_request_change_breakdown">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_change_breakdown" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_change_breakdown") throw new Error("Expected pull request change breakdown");
  return reply.reply.breakdown ?? null;
}

export async function pullRequestListStats(client: GupsClient, input: PullRequestRead<"pull_request_list_stats">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_list_stats" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_list_stats") throw new Error("Expected pull request list stats");
  return reply.reply.stats;
}

export async function pullRequestFilterOptions(client: GupsClient, input: PullRequestRead<"pull_request_filter_options">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_filter_options" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_filter_options") throw new Error("Expected pull request filter options");
  return reply.reply.result;
}

export async function listPullRequestFiles(client: GupsClient, input: PullRequestRead<"pull_request_files">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_files" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_files") throw new Error("Expected pull request files");
  return reply.reply.result;
}

export async function pullRequestFilePatch(client: GupsClient, input: PullRequestRead<"pull_request_file_patch">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_file_patch" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_file_patch") throw new Error("Expected pull request file patch");
  return reply.reply.result;
}

export async function listPullRequestReviewThreads(client: GupsClient, input: PullRequestRead<"pull_request_review_threads">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_review_threads" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_review_threads") throw new Error("Expected pull request review threads");
  return reply.reply.result;
}

export async function listPullRequestReviewComments(client: GupsClient, input: PullRequestRead<"pull_request_review_comments">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_review_comments" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_review_comments") throw new Error("Expected pull request review comments");
  return reply.reply.result;
}

export async function pullRequestReviewOperation(client: GupsClient, input: PullRequestRead<"pull_request_review_operation">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_review_operation" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_review_operation") throw new Error("Expected pull request review operation");
  return reply.reply.operation;
}

export async function listPullRequestReviewerCandidates(client: GupsClient, input: PullRequestRead<"pull_request_reviewer_candidates">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_reviewer_candidates" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_reviewer_candidates") throw new Error("Expected pull request reviewer candidates");
  return reply.reply.result;
}

export async function listPullRequestLabelCandidates(client: GupsClient, input: PullRequestRead<"pull_request_label_candidates">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_label_candidates" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_label_candidates") throw new Error("Expected pull request label candidates");
  return reply.reply.result;
}

export async function listPullRequestWriteOperations(client: GupsClient, input: PullRequestRead<"pull_request_write_operations">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_write_operations" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_write_operations") throw new Error("Expected pull request write operations");
  return reply.reply.operations;
}

export async function listPullRequestManagementOperations(client: GupsClient, input: PullRequestRead<"pull_request_management_operations">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_management_operations" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_management_operations") throw new Error("Expected pull request management operations");
  return reply.reply.operations;
}

/** Journal before sending. After a lost reply, read the original receipt and operation. */
export async function mutatePullRequestReview(client: GupsClient, id: CommandEnvelope["id"], input: PullRequestCommand<"mutate_pull_request_review">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "mutate_pull_request_review" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request review receipt");
  return reply.receipt;
}

/** Put this link in the turn's text and include the saved record in FileContexts.review_comments. */
export function reviewCommentReference({ context_id, label }: Pick<ReviewCommentContext, "context_id" | "label">) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(context_id)) throw new Error("Invalid review context ID");
  const cleanLabel = label.replace(/[\[\]\\\r\n]/g, " ").trim().replace(/\s+/g, " ");
  return `[${cleanLabel || "review-comment"}](t3-context://v1/review-comment/${context_id})`;
}

export async function pullRequestFilesViewed(client: GupsClient, input: PullRequestRead<"pull_request_files_viewed">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_files_viewed" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_files_viewed") throw new Error("Expected pull request files viewed");
  return reply.reply.result;
}

export async function pullRequestArtifacts(
  client: GupsClient, input: PullRequestRead<"pull_request_artifacts">, signal?: AbortSignal,
) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_artifacts" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_artifacts") throw new Error("Expected pull request artifacts");
  return reply.reply.result;
}

export async function pullRequestStack(client: GupsClient, input: PullRequestRead<"pull_request_stack">, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_stack" } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_stack") throw new Error("Expected pull request stack");
  return reply.reply.stack;
}

/** Journal before sending. After a lost reply, read the original receipt and operation. */
export async function writePullRequest(client: GupsClient, id: CommandEnvelope["id"], input: PullRequestCommand<"write_pull_request">) {
  const reply = await client.call({ type: "submit", command: { id, command: { ...input, type: "write_pull_request" } } });
  if (reply.type !== "submitted") throw new Error("Expected pull request write receipt");
  return reply.receipt;
}

export async function pullRequestWriteOperation(client: GupsClient, input: PullRequestRead<"pull_request_write_operation">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_write_operation" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_write_operation") throw new Error("Expected pull request write operation");
  return reply.reply.operation;
}

/** Use null for until to remove the watch. Read updates after pull_requests_changed. */
export async function setPullRequestWatch(client: GupsClient, input: PullRequestRead<"set_pull_request_watch">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "set_pull_request_watch" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_watch_state") throw new Error("Expected pull request watch state");
  return reply.reply.state;
}

export async function pullRequestWatchState(client: GupsClient, input: PullRequestRead<"pull_request_watch_state">) {
  const reply = await client.call({ type: "workspace", call: { ...input, type: "pull_request_watch_state" } });
  if (reply.type !== "workspace" || reply.reply.type !== "pull_request_watch_state") throw new Error("Expected pull request watch state");
  return reply.reply.state;
}

type WriteCommand = PullRequestCommand<"write_pull_request">;
type WriteRequest = WriteCommand["request"];
type WriteAction<K extends WriteRequest["action"]["kind"]> = Omit<Extract<WriteRequest["action"], { kind: K }>, "kind">;
type EditInput<K extends WriteRequest["action"]["kind"]> = Omit<WriteCommand, "request"> & {
  request: Omit<WriteRequest, "action"> & WriteAction<K>;
};

/** T3's pullRequests.update: omitted fields stay as they are. Journal first; read the receipt and operation after a lost reply. */
export async function updatePullRequest(client: GupsClient, id: CommandEnvelope["id"], input: EditInput<"update_pull_request">) {
  const { request: { target, repository, ...action }, ...rest } = input;
  return writePullRequest(client, id, { ...rest, request: { target, repository, action: { ...action, kind: "update_pull_request" } } });
}

/** T3's pullRequests.updateComment. Journal first; read the receipt and operation after a lost reply. */
export async function updatePullRequestComment(client: GupsClient, id: CommandEnvelope["id"], input: EditInput<"update_comment">) {
  const { request: { target, repository, ...action }, ...rest } = input;
  return writePullRequest(client, id, { ...rest, request: { target, repository, action: { ...action, kind: "update_comment" } } });
}

/** T3's pullRequests.comment. Journal first; read the receipt and operation after a lost reply. */
export async function addPullRequestComment(client: GupsClient, id: CommandEnvelope["id"], input: EditInput<"add_comment">) {
  const { request: { target, repository, body }, ...rest } = input;
  return writePullRequest(client, id, { ...rest, request: { target, repository, action: { body, kind: "add_comment" } } });
}

export async function requestPullRequestReviewers(client: GupsClient, id: CommandEnvelope["id"], input: EditInput<"request_reviewers">) {
  const { request: { target, repository, reviewers, requested }, ...rest } = input;
  return writePullRequest(client, id, { ...rest, request: { target, repository, action: { reviewers, requested, kind: "request_reviewers" } } });
}

export async function setPullRequestLabels(client: GupsClient, id: CommandEnvelope["id"], input: EditInput<"set_labels">) {
  const { request: { target, repository, labels, applied }, ...rest } = input;
  return writePullRequest(client, id, { ...rest, request: { target, repository, action: { labels, applied, kind: "set_labels" } } });
}
