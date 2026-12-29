import type { GupsClient } from "./client-core";
import type { Call, Command, CommandEnvelope, PinHomePlacement, Thread } from "./generated/protocol";

type SettledShelfQuery = Omit<Extract<Call, { type: "older_settled_threads" }>, "type" | "limit"> & { limit?: number };

export async function listOlderSettledThreads(client: GupsClient, query: SettledShelfQuery = {}) {
  const reply = await client.call({
    type: "older_settled_threads",
    ...query,
    limit: Math.min(query.limit ?? client.welcome.page_records, client.welcome.page_records),
  });
  if (reply.type !== "snapshot" || !reply.snapshot.window.older_settled) {
    throw new Error("Expected settled shelf snapshot");
  }
  const { cursor, threads, sidebar, window } = reply.snapshot;
  return { cursor, threads, sidebar, ...window.older_settled };
}

type StatusCommand = Extract<Command, { type: "update_conversation_status" }>;
type ThreadStatusInput = Pick<CommandEnvelope, "id"> & Omit<StatusCommand, "type" | "action">;

async function submitStatus(client: GupsClient, { id, ...thread }: ThreadStatusInput, action: StatusCommand["action"]) {
  const reply = await client.call({ type: "submit", command: { id, command: { type: "update_conversation_status", ...thread, action } } });
  if (reply.type !== "submitted") throw new Error("Expected thread status receipt");
  return reply.receipt;
}

export const markThreadUnread = (client: GupsClient, input: ThreadStatusInput) =>
  submitStatus(client, input, { kind: "mark_unread" });

export const pinThreadAtHome = (client: GupsClient, input: ThreadStatusInput & { home_placement: PinHomePlacement }) => {
  const { home_placement, ...thread } = input;
  return submitStatus(client, thread, { kind: "pin", home_placement });
};

export async function readHomeThreadGroup(client: GupsClient, group: Extract<Call, { type: "home_thread_group" }>["group"]) {
  const reply = await client.call({ type: "home_thread_group", group });
  if (reply.type !== "home_thread_group") throw new Error("Expected home thread group");
  return reply.members;
}

export function setThreadTag(client: GupsClient, input: ThreadStatusInput & { tag: string; tagged: boolean }) {
  const { tag, tagged, ...thread } = input;
  return submitStatus(client, thread, { kind: "set_tag", tag, tagged });
}

export function setThreadAutoSettle(client: GupsClient, input: ThreadStatusInput & { enabled: boolean }) {
  const { enabled, ...thread } = input;
  return submitStatus(client, thread, { kind: "set_auto_settle", enabled });
}

export const regenerateThreadTitle = (client: GupsClient, input: ThreadStatusInput) =>
  submitStatus(client, input, { kind: "regenerate_title" });

type RegenerateTitleCommand = Extract<Command, { type: "regenerate_thread_title" }>;

export async function requestThreadTitleRegeneration(
  client: GupsClient,
  { id, ...thread }: Pick<CommandEnvelope, "id"> & Omit<RegenerateTitleCommand, "type">,
) {
  const reply = await client.call({ type: "submit", command: { id, command: { type: "regenerate_thread_title", ...thread } } });
  if (reply.type !== "submitted") throw new Error("Expected title regeneration receipt");
  return reply.receipt;
}

export function readThreadTitleRegeneration(thread: Thread) {
  return thread.lifecycle?.status?.title_regeneration;
}

type AutoSettlePolicyCommand = Extract<Command, { type: "set_thread_auto_settle_policy" }>;

export async function configureThreadAutoSettle(client: GupsClient, input: Pick<CommandEnvelope, "id"> & Omit<AutoSettlePolicyCommand, "type">) {
  const { id, ...configuration } = input;
  const reply = await client.call({ type: "submit", command: { id, command: { type: "set_thread_auto_settle_policy", ...configuration } } });
  if (reply.type !== "submitted") throw new Error("Expected auto-settle policy receipt");
  return reply.receipt;
}

/** Exact, case-sensitive tag matching. The caller applies visibility inheritance to descendants. */
export function threadHasHiddenTag(thread: Thread, hiddenTags: readonly string[] | null): boolean {
  const tags = thread.lifecycle?.status?.tags;
  return hiddenTags?.some(tag => tags?.includes(tag) === true) === true;
}
