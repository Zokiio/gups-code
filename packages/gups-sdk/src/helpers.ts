import {
  FEEDBACK_FEATURE, GIT_EXTRAS_FEATURE, HOME_THREAD_ORDER_FEATURE, INTERACTIVE_FEATURE, MCP_APPS_FEATURE,
  PROVIDER_ACTIONS_FEATURE, PROVIDER_INSTANCES_FEATURE, PROVIDER_MANAGEMENT_FEATURE, TURN_USAGE_FEATURE,
} from "./generated/version";
import type { GupsClient } from "./client-core";
import type { Call, CommandEnvelope, Reply, View, ProviderAuthorizationInteraction, ProviderCliChallenge } from "./generated/protocol";
export async function listProjects(client: GupsClient, before: Extract<Call, { type: "projects" }>["before"] = null, limit = client.welcome.page_records) {
  const reply = await client.call({ type: "projects", before, limit: Math.min(limit, client.welcome.page_records) });
  if (reply.type !== "projects") throw new Error("Expected projects reply");
  return reply;
}
export async function listThreads(client: GupsClient, before: Extract<Call, { type: "threads" }>["before"] = null, limit = client.welcome.page_records) {
  const reply = await client.call({ type: "threads", before, limit: Math.min(limit, client.welcome.page_records) });
  if (reply.type !== "threads") throw new Error("Expected threads reply");
  return reply;
}
export async function* history(client: GupsClient, thread: string) {
  let before: Extract<Call, { type: "history" }>["before"] = null;
  do {
    const reply: Reply = await client.call({ type: "history", thread, before, limit: client.welcome.page_records });
    if (reply.type !== "history") throw new Error("Expected history reply");
    yield reply.page;
    before = reply.page.next_before ?? null;
  } while (before);
}
export const watch = (client: GupsClient, view: View) => client.stream({ type: "watch", view, after: null });
export const watchCatalog = (client: GupsClient) => watch(client, "catalog");
export const watchThread = (client: GupsClient, thread: string) => watch(client, { thread });
export function sendMessage(client: GupsClient, envelope: CommandEnvelope & { command: Extract<CommandEnvelope["command"], { type: "send_turn" }> }) {
  return client.call({ type: "submit", command: envelope });
}
export function forkThread(client: GupsClient, envelope: CommandEnvelope & { command: Extract<CommandEnvelope["command"], { type: "fork_thread" }> }) {
  return client.call({ type: "submit", command: envelope });
}
export function stopTurn(client: GupsClient, envelope: CommandEnvelope & { command: Extract<CommandEnvelope["command"], { type: "stop" }> }) {
  return client.call({ type: "submit", command: envelope });
}

export const watchPromptSuggestion = (client: GupsClient, thread: string) => client.call({ type: "watch_prompt_suggestion", thread });
export async function nativeGoal(client: GupsClient, thread: string) {
  const reply = await client.call({ type: "native_goal", thread });
  if (reply.type !== "native_goal") throw new Error("Expected native goal reply");
  return reply.goal;
}
export async function* contentTerminals(client: GupsClient, thread: string, run: string) {
  let after: string | null = null;
  do {
    const reply: Reply = await client.call({ type: "content_terminals", thread, run, after, limit: client.welcome.page_records });
    if (reply.type !== "content_terminals") throw new Error("Expected terminal page reply");
    yield reply.page;
    after = reply.page.next ?? null;
  } while (after !== null);
}

/** Transient sign-in calls must never be journaled or automatically retried. */
export const providerManagementFeatures = [PROVIDER_INSTANCES_FEATURE, PROVIDER_ACTIONS_FEATURE, PROVIDER_MANAGEMENT_FEATURE];
export async function providerSignInInteraction(client: GupsClient, reference: Extract<Call, { type: "provider_auth_interaction" }>['reference']) {
  const reply = await client.call({ type: "provider_auth_interaction", reference });
  if (reply.type !== "provider_interaction") throw new Error("Expected sign-in interaction reply");
  return reply.interaction;
}
const googleOrigin = "https://accounts.google.com";
const googleRedirect = "https://antigravity.google/oauth-callback";

function invalidAuthorization(): never {
  throw new Error("Invalid authorization interaction");
}

function pageUrl(value: string, limit = 8192) {
  if (!value || value.length > limit || /[\s\\#\x00-\x1f\x7f]/.test(value)) invalidAuthorization();
  let url: URL;
  try { url = new URL(value); } catch { return invalidAuthorization(); }
  if (url.protocol !== "https:" || url.username || url.password) invalidAuthorization();
  return url;
}

function unique(url: URL, name: string) {
  const values = url.searchParams.getAll(name);
  if (values.length !== 1 || !values[0]) invalidAuthorization();
  return values[0];
}

/** A CLI can only ask to open its own sign-in site. */
export function providerCliPage(page: ProviderCliChallenge) {
  const { url, device_code: code, method } = page;
  if ((method === "codex_api_key" || method === "copilot_token" || method === "antigravity_gemini_key" ||
      method === "antigravity_platform_project" || method === "antigravity_platform_key" ||
      method === "antigravity_enterprise_project") && url == null && code == null) return undefined;
  if (!url) invalidAuthorization();
  const link = pageUrl(url, 16_384);
  if (link.port) invalidAuthorization();
  switch (method) {
    case "codex_device":
      if (link.hostname === "auth.openai.com" && code && /^[A-Za-z0-9-]{1,256}$/.test(code)) return url;
      break;
    case "codex_browser":
      if (link.hostname === "auth.openai.com" && code == null) return url;
      break;
    case "copilot_device":
      if (url === "https://github.com/login/device" && code && /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return url;
      break;
    case "claude_subscription": case "claude_console": case "claude_sso":
      if (/(^|\.)(claude\.ai|claude\.com|anthropic\.com)$/.test(link.hostname) && code == null) return url;
  }
  invalidAuthorization();
}

/** Validate the link against the selected account before passing it to a shell. */
export function providerAuthorizationUrl(interaction: ProviderAuthorizationInteraction, provider: "codex" | "antigravity" = "codex"): string {
  const url = pageUrl(interaction.url);
  const origin = provider === "antigravity" ? googleOrigin : "https://auth.openai.com";
  if (interaction.purpose !== "authorization_url" || interaction.expected_origin !== origin || url.origin !== origin) invalidAuthorization();
  if (provider === "antigravity") {
    const state = unique(url, "state");
    if (url.pathname !== "/o/oauth2/auth" || state.length > 512 || /[\s\x00-\x1f\x7f]/.test(state)
      || unique(url, "response_type") !== "code" || unique(url, "redirect_uri") !== googleRedirect) invalidAuthorization();
  }
  return interaction.url;
}

/** Bind a code from the Google return page to this transient sign-in. */
export function antigravityCallbackUrl(interaction: ProviderAuthorizationInteraction, input: string): string {
  const state = unique(new URL(providerAuthorizationUrl(interaction, "antigravity")), "state");
  const valid = /^[\w./~-]{1,2048}$/;
  if (/[\r\n]/.test(input)) invalidAuthorization();
  const value = input.trim();
  const response = new URL(googleRedirect);
  let code = value;
  if (!valid.test(value)) {
    const url = pageUrl(value);
    if (url.origin + url.pathname !== googleRedirect || url.searchParams.has("error")
      || unique(url, "state") !== state) invalidAuthorization();
    code = unique(url, "code");
    if (!valid.test(code) || /[\r\n]/.test(code)) invalidAuthorization();
  }
  response.searchParams.set("state", state);
  response.searchParams.set("code", code);
  return response.toString();
}

/** Interactive metadata is separate from account management and native effect authority. */
export const mcpAppFeatures = [PROVIDER_INSTANCES_FEATURE, PROVIDER_ACTIONS_FEATURE, INTERACTIVE_FEATURE, MCP_APPS_FEATURE];
/** The caller must present and confirm the daemon's native-log disclosure before Submit. */
export const providerFeedbackFeatures = [PROVIDER_INSTANCES_FEATURE, PROVIDER_ACTIONS_FEATURE, INTERACTIVE_FEATURE, FEEDBACK_FEATURE];

export const homeThreadOrderFeature = HOME_THREAD_ORDER_FEATURE;
type HomeMove = Extract<Extract<CommandEnvelope["command"], { type: "update_conversation_status" }>["action"], { kind: "move_home" }>;
// A home move still needs the revision it read; only the four replay-safe actions may omit it.
type HomeMoveInput = Pick<CommandEnvelope, "id"> & Pick<Extract<CommandEnvelope["command"], { type: "update_conversation_status" }>, "project" | "thread"> & { expected_revision: number | null } & Pick<HomeMove, "group" | "observed"> & { anchor: string; key?: string };
/** Keep the original envelope ID for receipt reconciliation. Never retry an uncertain move. */
export function moveThreadBefore(client: GupsClient, input: HomeMoveInput) {
  return moveHomeThread(client, input, { kind: "before", thread: input.anchor, ...(input.key === undefined ? {} : { key: input.key }) });
}
export function moveThreadAfter(client: GupsClient, input: HomeMoveInput) {
  return moveHomeThread(client, input, { kind: "after", thread: input.anchor, ...(input.key === undefined ? {} : { key: input.key }) });
}
function moveHomeThread(client: GupsClient, input: HomeMoveInput, placement: HomeMove["placement"]) {
  return client.call({ type: "submit", command: { id: input.id, command: { type: "update_conversation_status", project: input.project, thread: input.thread, expected_revision: input.expected_revision, action: { kind: "move_home", group: input.group, observed: input.observed, placement } } } });
}

export const gitExtrasFeature = GIT_EXTRAS_FEATURE;
export async function branchPullRequest(client: GupsClient, project: string) {
  const reply = await client.call({ type: "workspace", call: { type: "branch_pull_request", project } });
  if (reply.type !== "workspace" || reply.reply.type !== "branch_pull_request") throw new Error("Expected branch pull request reply");
  return reply.reply.result;
}
export async function gitStatus(client: GupsClient, project: string, signal?: AbortSignal) {
  const reply = await client.call({ type: "workspace", call: { type: "git_status", project } }, signal);
  if (reply.type !== "workspace" || reply.reply.type !== "git_status") throw new Error("Expected git status reply");
  return reply.reply.status;
}
/** Explicit opt-in; SDK defaults keep the legacy run and thread shapes. */
export const conversationUsageFeature = TURN_USAGE_FEATURE;
/** Retained per-native-turn counts, with cache tokens included in input. */
export function runUsage(run: import("./generated/protocol").Run) { return run.usage ?? null; }
/** Latest native session counters and context occupancy, which are distinct measurements. */
export function threadUsage(thread: import("./generated/protocol").Thread) { return thread.usage ?? null; }

export const watchStartupPhase = (client: GupsClient, thread: string) => client.call({ type: "watch_startup_phase", thread });
