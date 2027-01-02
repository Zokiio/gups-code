import { GUEST_ATTACHMENT_READ_CHUNK_BYTES, GUEST_MESSAGE_MAX_ATTACHMENT_BYTES } from "./generated/version";
import { sha256Hex } from "./sha256";
import type { GupsClient } from "./client-core";
import type {
  Attachment,
  Call,
  GuestAttachment,
  GuestAttachmentChunk,
  GuestShare,
  GuestSharePreview,
  RelayState,
  Reply,
} from "./generated/protocol";

type Preview = Omit<Extract<Call, { type: "guest_share_preview" }>, "type">;
type Link = Omit<Extract<Call, { type: "guest_share_link" }>, "type">;
export type GuestAttachmentReadRequest = Omit<Extract<Call, { type: "guest_attachment_read" }>, "type" | "offset">;
export type GuestAttachmentPromoteRequest = Omit<Extract<Call, { type: "guest_attachment_promote" }>, "type">;

const READ_WINDOW = 4;

/** The messages a guest would get, filtered by the daemon as it filters them for the guest.
 * Pass `before` for older ones. Needs `threads.share`. */
export async function readGuestSharePreview(client: GupsClient, request: Preview, signal?: AbortSignal): Promise<GuestSharePreview> {
  const reply = await client.call({ type: "guest_share_preview", ...request }, signal);
  if (reply.type !== "guest_share_preview") throw new Error("Expected a guest share preview");
  return reply.preview;
}

/** The one-time link of a new share. The daemon gives it out once and keeps no copy, so after any
 * failure make a new share instead of asking again. Keep it out of logs and storage. Pass
 * `guest_relay` if the way the host was shown is `shared`, once `GUEST_RELAY_CHOICE_FEATURE` is
 * negotiated. A daemon without it picks the way itself, so look at `by`. */
export async function readGuestShareLink(
  client: GupsClient, request: Link,
): Promise<Pick<Extract<Reply, { type: "guest_share_link" }>, "url" | "by">> {
  const reply = await client.call({ type: "guest_share_link", ...request });
  if (reply.type !== "guest_share_link") throw new Error("Expected a guest share link");
  return { url: reply.url, by: reply.by };
}

/** Publishes every current share of the environment, then all of them again after each change.
 * Intermediate states may be skipped. Aborting resolves and cancels the watch. */
export async function watchGuestShares(
  client: GupsClient,
  signal: AbortSignal,
  publish: (shares: GuestShare[]) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_guest_shares" });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  // A synchronous transport can abort while sending the watch request.
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "guest_shares") throw new Error("Expected guest shares");
      publish(item.value.body.shares);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await watch.cancel().catch(() => {});
    else await watch.cancel();
  }
}

/** The relay the daemon connects out to. Needs `access.read`. */
export async function readRelayState(client: GupsClient): Promise<RelayState> {
  const reply = await client.call({ type: "relay_state" });
  if (reply.type !== "relay_state") throw new Error("Expected the relay state");
  return reply.state;
}

/** Connects the daemon to `ADDRESS#KEY`, or to no relay with `null`. The key may be left out for
 * the relay used last. After a lost reply, read the state. Needs `access.manage`. */
export async function setRelay(client: GupsClient, relay: string | null): Promise<RelayState> {
  const reply = await client.call({ type: "set_relay", relay });
  if (reply.type !== "relay_state") throw new Error("Expected the relay state");
  return reply.state;
}

/** Whether guest links may go through the relay that needs no setup, while nothing else leads to
 * the daemon. Off cuts off the guests who came through it. Needs `access.manage`. */
export async function setGuestRelay(client: GupsClient, on: boolean): Promise<RelayState> {
  const reply = await client.call({ type: "set_guest_relay", on });
  if (reply.type !== "relay_state") throw new Error("Expected the relay state");
  return reply.state;
}

async function readGuestChunk(
  client: GupsClient,
  request: GuestAttachmentReadRequest,
  offset: number,
  signal?: AbortSignal,
): Promise<GuestAttachmentChunk> {
  const reply = await client.call({ type: "guest_attachment_read", ...request, offset }, signal);
  if (reply.type !== "guest_attachment_read") throw new Error("Expected a guest attachment chunk");
  const chunk = reply.chunk;
  if (
    chunk.offset !== offset
    || chunk.attachment.id !== request.attachment
    || chunk.bytes.length > GUEST_ATTACHMENT_READ_CHUNK_BYTES
  ) {
    throw new Error("Invalid guest attachment chunk");
  }
  return chunk;
}

/** Reads a guest message attachment in bounded 64 KiB chunks and verifies total size and SHA-256
 * digest against the daemon's descriptor. Needs `threads.share` and `conversations.read`. */
export async function readGuestAttachment(
  client: GupsClient,
  request: GuestAttachmentReadRequest,
  signal?: AbortSignal,
): Promise<{ attachment: GuestAttachment; bytes: Uint8Array }> {
  const first = await readGuestChunk(client, request, 0, signal);
  const attachment = first.attachment;
  if (
    !Number.isSafeInteger(attachment.size)
    || attachment.size <= 0
    || attachment.size > GUEST_MESSAGE_MAX_ATTACHMENT_BYTES
  ) {
    throw new Error("Invalid guest attachment size");
  }
  const expected = JSON.stringify(attachment);
  const result = new Uint8Array(attachment.size);
  const accept = (chunk: GuestAttachmentChunk) => {
    const expectedLen = Math.min(GUEST_ATTACHMENT_READ_CHUNK_BYTES, attachment.size - chunk.offset);
    const expectedEof = chunk.offset + expectedLen >= attachment.size;
    if (
      JSON.stringify(chunk.attachment) !== expected
      || chunk.bytes.length !== expectedLen
      || chunk.eof !== expectedEof
    ) {
      throw new Error("Guest attachment changed or incomplete");
    }
    result.set(chunk.bytes, chunk.offset);
  };
  accept(first);
  let next = first.bytes.length;
  let failure: { error: unknown } | undefined;
  const worker = async () => {
    while (!failure && next < attachment.size) {
      const offset = next;
      next += GUEST_ATTACHMENT_READ_CHUNK_BYTES;
      try {
        accept(await readGuestChunk(client, request, offset, signal));
      } catch (error) {
        failure ??= { error };
      }
    }
  };
  const remainingChunks = Math.ceil((attachment.size - next) / GUEST_ATTACHMENT_READ_CHUNK_BYTES);
  await Promise.all(Array.from({ length: Math.min(READ_WINDOW, remainingChunks) }, worker));
  if (failure) throw failure.error;
  if (await sha256Hex(result) !== attachment.digest) {
    throw new Error("Guest attachment digest mismatch");
  }
  return { attachment, bytes: result };
}

/** Convenience wrapper returning a verified `Blob` for host preview. */
export async function readGuestAttachmentBlob(
  client: GupsClient,
  request: GuestAttachmentReadRequest,
  signal?: AbortSignal,
): Promise<Blob> {
  const { attachment, bytes } = await readGuestAttachment(client, request, signal);
  return new Blob([new Uint8Array(bytes)], { type: attachment.mime });
}

/** Promotes all attachments of a pending guest message directly into sealed Core attachments on
 * the daemon (idempotent on retry; zero byte round-trip). Needs `threads.share`,
 * `conversations.read`, and `conversations.operate`. */
export async function promoteGuestAttachments(
  client: GupsClient,
  request: GuestAttachmentPromoteRequest,
  signal?: AbortSignal,
): Promise<Attachment[]> {
  const reply = await client.call({ type: "guest_attachment_promote", ...request }, signal);
  if (reply.type !== "guest_attachment_promote") {
    throw new Error("Expected promoted guest attachments");
  }
  return reply.attachments;
}
