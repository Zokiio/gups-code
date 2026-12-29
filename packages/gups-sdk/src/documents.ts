import { DOCUMENTS_FEATURE } from "./generated/version";
import { GupsClient, RemoteError, type Subscription } from "./client-core";
import type { Call, DocumentChange } from "./generated/protocol";

export const documentsFeature = DOCUMENTS_FEATURE;
export const serverSettingsNamespace = "gups.server-settings";
export const keybindingsNamespace = "gups.keybindings";
export const threadSettingsNamespace = "gups.thread-settings";
export class DocumentOutcomeUnknownError extends Error {
  constructor(readonly reason: unknown) { super("Document write outcome unknown; read its revision before another explicit write"); }
}
/** A watch missed changes. Re-watch to receive the current state first. */
export class DocumentLaggedError extends Error {
  constructor(readonly revision: number) { super("Document watcher lagged; subscribe again for current state"); }
}
export async function readDocument(client: GupsClient, namespace: string) {
  const reply = await client.call({ type: "document_read", namespace });
  if (reply.type !== "document_read") throw new Error("Expected document state");
  return reply.state;
}
/**
 * At most 64 non-null documents and 1,024 distinct written names per home.
 * Null deletes free a live slot and retain the name's revision as a tombstone.
 * Names are never evicted. Recreating a document continues its last revision.
 * Never retry this call automatically. Read after a lost reply.
 */
export async function writeDocument(client: GupsClient, input: Omit<Extract<Call, { type: "document_write" }>, "type">) {
  try {
    const reply = await client.call({ type: "document_write", ...input });
    if (reply.type !== "document_write") throw new DocumentOutcomeUnknownError("Unexpected document write reply");
    return reply.written;
  } catch (error) {
    if (error instanceof RemoteError && (error.detail.document_refusal != null || ["forbidden", "invalid", "too_large", "busy", "unavailable"].includes(error.detail.code))) throw error;
    if (error instanceof DocumentOutcomeUnknownError) throw error;
    throw new DocumentOutcomeUnknownError(error);
  }
}
/**
 * A lazy document watch with the same cancel/return operations as Subscription.
 * Cancellation ends pending reads normally and discards queued changes.
 */
export class DocumentWatch implements AsyncIterableIterator<DocumentChange> {
  private sub?: Subscription;
  private finished = false;
  private removeAbort = () => {};
  constructor(private readonly client: GupsClient, private readonly namespace: string, private readonly signal?: AbortSignal) {}
  [Symbol.asyncIterator]() { return this; }
  async next(): Promise<IteratorResult<DocumentChange>> {
    if (this.finished) return { value: undefined, done: true };
    if (this.signal?.aborted) { void this.cancel().catch(() => {}); return { value: undefined, done: true }; }
    try {
      if (!this.sub) {
        this.sub = this.client.call({ type: "watch_document", namespace: this.namespace });
        const signal = this.signal;
        if (signal) {
          const abort = () => { void this.cancel().catch(() => {}); };
          signal.addEventListener("abort", abort, { once: true });
          this.removeAbort = () => { signal.removeEventListener("abort", abort); this.removeAbort = () => {}; };
          void this.sub.closed.then(() => this.removeAbort());
          // A transport may deliver synchronously while opening the subscription.
          if (signal.aborted) abort();
        }
      }
      const item = await this.sub.next();
      if (item.done || this.finished) {
        this.finished = true; this.removeAbort();
        return { value: undefined, done: true };
      }
      if (item.value.frame !== "document_changed") throw new Error("Expected document change");
      return { value: item.value.body.change, done: false };
    } catch (error) {
      this.finished = true; this.removeAbort();
      await this.sub?.cancel();
      if (error instanceof RemoteError && error.detail.document_refusal?.type === "lagged") {
        throw new DocumentLaggedError(error.detail.document_refusal.revision);
      }
      throw error;
    }
  }
  /** Sends Cancel once if active. Also works before the first next(), without opening a watch. */
  cancel(): Promise<void> {
    this.finished = true; this.removeAbort();
    return this.sub?.cancel() ?? Promise.resolve();
  }
  /** Cancels outside an async generator, so a pending next() cannot block return(). */
  async return(): Promise<IteratorResult<DocumentChange>> {
    await this.cancel();
    return { value: undefined, done: true };
  }
}
/**
 * Starts on the first next(). Abort, cancel(), return(), and breaking iteration end the watch.
 * Throws DocumentLaggedError on overflow or DocumentWatchGapError on a revision gap.
 * Both errors end only this watch. Re-watch for current state; no automatic retry.
 */
export function watchDocument(client: GupsClient, namespace: string, options: { signal?: AbortSignal } = {}): DocumentWatch {
  return new DocumentWatch(client, namespace, options.signal);
}
