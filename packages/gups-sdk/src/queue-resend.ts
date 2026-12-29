import { STABLE_QUEUE_REVISION_FEATURE } from "./generated/version";
import type { Command, QueueSummary, Run } from "./generated/protocol";
import type { Submitted } from "./submissions";

/**
 * gupd keeps the queue's revision while a continuation or restart replacement advances, and admits
 * `continue_run` ahead of turns blocked without a hold (#540).
 */
export const stableQueueRevisions = (features: readonly string[]) => features.includes(STABLE_QUEUE_REVISION_FEATURE);

/** Sends of one command, the first included. */
export const MAX_QUEUE_SENDS = 3;
/** How long a rejected send waits for the watch to show a newer revision before it stands. */
export const NEWER_REVISION_WAIT_MS = 2_000;
/** How long Resume waits for the watch to show the continuation ahead of the held turns. */
export const CONTINUATION_WAIT_MS = 5_000;

/**
 * gupd's queue rejection reasons recorded in `held-queue-resume.jsonl`. The desktop uses
 * the file enqueue and file edit reasons to decide whether to wait for a newer revision.
 * The map also identifies the recorded `resume_queue` rejection.
 */
export const QUEUE_CHANGED_REASONS = {
  resume_queue: "queue changed or cleanup still open",
  enqueue_file_context: "Queue revision changed; refresh and retry",
  edit_queued_context: "Queue project/store or revision changed; refresh and retry",
} as const satisfies Partial<Record<Command["type"], string>>;

type ResentCommand = keyof typeof QUEUE_CHANGED_REASONS;

/** What the fence reads of a thread: its queue's summary and its runs. */
export interface QueueFenceState {
  queue: { summary?: Pick<QueueSummary, "revision" | "observed_predecessor"> | null };
  runs: readonly Run[];
}

/** A watched value: its current state and a listener for each change. */
export interface Observed<State> {
  get(): State;
  subscribe(listener: () => void): () => void;
}

/** gupd rejected `submitted` as built from a queue revision that has since moved. */
export function rejectedAsChanged(submitted: Submitted): boolean {
  if (submitted.state !== "receipted" || submitted.receipt.outcome.type !== "rejected") return false;
  const type = submitted.envelope.command.type;
  return type in QUEUE_CHANGED_REASONS && submitted.receipt.outcome.reason === QUEUE_CHANGED_REASONS[type as ResentCommand];
}

/**
 * Sends `send()` (which builds its command from the store's current summary), and again while gupd
 * rejects it as changed and the watch shows a newer revision than the one it was built at, at most
 * {@link MAX_QUEUE_SENDS} sends. Returns the last answer.
 */
export async function sendWhileQueueMoves(store: Observed<QueueFenceState>, send: () => Promise<Submitted>): Promise<Submitted> {
  let built = store.get().queue.summary?.revision ?? -1;
  let submitted = await send();
  for (let sends = 1; sends < MAX_QUEUE_SENDS && rejectedAsChanged(submitted); sends++) {
    const seen = built;
    if (!(await until(store, (s) => (s.queue.summary?.revision ?? -1) > seen, NEWER_REVISION_WAIT_MS))) break;
    built = store.get().queue.summary?.revision ?? -1;
    submitted = await send();
  }
  return submitted;
}

/** Resolves true once `predicate` holds for the store's state, false after `ms`. */
export function until<State>(store: Observed<State>, predicate: (state: State) => boolean, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (predicate(store.get())) return resolve(true);
    const timer = setTimeout(() => {
      unsubscribe();
      resolve(false);
    }, ms);
    const unsubscribe = store.subscribe(() => {
      if (!predicate(store.get())) return;
      clearTimeout(timer);
      unsubscribe();
      resolve(true);
    });
  });
}
