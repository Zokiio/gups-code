import { ATTACHMENT_CHUNK_BYTES } from "./generated/version";
import { sha256Hex } from "./sha256";
import type { GupsClient } from "./client-core";
import type { AttachmentReadChunk, Binding, Call, QueuedAttachmentBinding } from "./generated/protocol";

type ReadCall = Extract<Extract<Call, { type: "workspace" }>["call"], { type: "attachment_read" }>;
export type AttachmentBinding = Binding | QueuedAttachmentBinding;
type AttachmentRequest = { binding: AttachmentBinding; id: ReadCall["id"] };
/** Chunk reads one `readAttachment` keeps in flight. The client queues workspace calls past gupd's per-connection limit. */
const READ_WINDOW = 4;
type Descriptor = AttachmentReadChunk["attachment"];
async function readChunk(client: GupsClient, request: AttachmentRequest, offset: number): Promise<AttachmentReadChunk> {
  const { binding, id } = request;
  const reply = await client.call({ type: "workspace", call: "queue" in binding
    ? { type: "queued_attachment_read", binding, id, offset }
    : { type: "attachment_read", binding, id, offset } });
  if (reply.type !== "workspace" || reply.reply.type !== "attachment_read") throw new Error("Expected attachment chunk");
  const chunk = reply.reply.chunk;
  if (chunk.offset !== offset || chunk.attachment.id !== request.id || chunk.bytes.length > ATTACHMENT_CHUNK_BYTES) throw new Error("Invalid attachment chunk");
  return chunk;
}
/**
 * Reads only attachments bound to a visible accepted message or a waiting queue revision. Never reads source files.
 * The first chunk fixes the descriptor; the rest are read a few at a time at their known offsets.
 */
export async function readAttachment(client: GupsClient, request: AttachmentRequest): Promise<{ attachment: Descriptor; bytes: Uint8Array }> {
  const first = await readChunk(client, request, 0);
  const attachment = first.attachment;
  const limit = attachment.kind === "image" ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
  if (!Number.isSafeInteger(attachment.size) || attachment.size < 0 || attachment.size > limit) throw new Error("Invalid attachment size");
  const expected = JSON.stringify(attachment);
  const result = new Uint8Array(attachment.size);
  const accept = (chunk: AttachmentReadChunk) => {
    if (JSON.stringify(chunk.attachment) !== expected || chunk.bytes.length !== Math.min(ATTACHMENT_CHUNK_BYTES, attachment.size - chunk.offset)) throw new Error("Attachment changed or incomplete");
    result.set(chunk.bytes, chunk.offset);
  };
  accept(first);
  let next = first.bytes.length;
  let failure: { error: unknown } | undefined;
  const worker = async () => {
    while (!failure && next < attachment.size) {
      const offset = next;
      next += ATTACHMENT_CHUNK_BYTES;
      try { accept(await readChunk(client, request, offset)); } catch (error) { failure ??= { error }; }
    }
  };
  // Every worker settles before a failure is reported, so no read outlives the call.
  await Promise.all(Array.from({ length: Math.min(READ_WINDOW, Math.ceil((attachment.size - next) / ATTACHMENT_CHUNK_BYTES)) }, worker));
  if (failure) throw failure.error;
  const digest = await sha256Hex(result);
  if (digest !== attachment.digest) throw new Error("Attachment digest mismatch");
  return { attachment, bytes: result };
}
export async function readAttachmentBlob(client: GupsClient, request: AttachmentRequest): Promise<Blob> {
  const { attachment, bytes } = await readAttachment(client, request);
  return new Blob([new Uint8Array(bytes)], { type: attachment.mime });
}

/** Delete a pending upload. False means absent or retained by an accepted/queued turn. */
export async function deleteAttachment(client: GupsClient, request: Omit<Extract<Extract<Call, { type: "workspace" }>["call"], { type: "attachment_delete" }>, "type">): Promise<boolean> {
  const reply = await client.call({ type: "workspace", call: { type: "attachment_delete", ...request } });
  if (reply.type !== "workspace" || reply.reply.type !== "attachment_delete") throw new Error("Expected attachment delete reply");
  return reply.reply.deleted;
}
