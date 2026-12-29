import { ConnectionFatalError, RemoteError, type GupsClient } from "./client-core";
import type {
  DaemonUpdateAccepted,
  DaemonUpdateRecord,
  DaemonUpdateRefusal,
  DaemonUpdateStaged,
  DaemonUpdateStatus,
  ReleaseSchemaMetadata,
} from "./generated/protocol";

/** The outcome of a stage or apply call. `uncertain` means the request may have been accepted:
 * read it back with {@link reconcileDaemonUpdate} by its request ID; never send it again on a
 * guess. */
export type DaemonUpdateResult<T> =
  | { kind: "done"; value: T }
  | { kind: "refused"; refusal: DaemonUpdateRefusal }
  | { kind: "uncertain" };

/** What the daemon runs and, for a grant holding `daemon.update` without limits, a review whose
 * token an apply needs. */
export async function daemonUpdateStatus(client: GupsClient, signal?: AbortSignal): Promise<DaemonUpdateStatus> {
  const reply = await client.call({ type: "daemon_update_status" }, signal);
  if (reply.type !== "daemon_update_status") throw new Error("Expected a daemon update status");
  return reply.status;
}

/** Stages a release the daemon downloads from its own feed. */
export async function stageDaemonUpdate(
  client: GupsClient,
  release: { targetVersion: string; manifestJson: string; signature: string; releaseSchema?: ReleaseSchemaMetadata },
): Promise<DaemonUpdateResult<DaemonUpdateStaged>> {
  const reply = await client.call({
    type: "stage_daemon_update",
    target_version: release.targetVersion,
    manifest_json: release.manifestJson,
    signature: release.signature,
    ...(release.releaseSchema ? { release_schema: release.releaseSchema } : {}),
  });
  if (reply.type === "daemon_update_staged") return { kind: "done", value: reply.staged };
  if (reply.type === "daemon_update_refused") return { kind: "refused", refusal: reply.refusal };
  throw new Error("Expected a staged release or a refusal");
}

/** Asks for the cutover under a review token. A lost reply or an unknown outcome is
 * `uncertain`; the daemon may have recorded the request. */
export async function applyDaemonUpdate(
  client: GupsClient,
  request: { requestId: string; reviewToken: string; targetVersion: string; sha256: string },
): Promise<DaemonUpdateResult<DaemonUpdateAccepted>> {
  let reply;
  try {
    reply = await client.call({
      type: "apply_daemon_update",
      request_id: request.requestId,
      review_token: request.reviewToken,
      target_version: request.targetVersion,
      sha256: request.sha256,
    });
  } catch (error) {
    // A definite refusal recorded nothing; a lost connection or fatal frame may have.
    const definite = error instanceof RemoteError && !(error instanceof ConnectionFatalError)
      && error.detail.code !== "outcome_unknown";
    if (definite) throw error;
    return { kind: "uncertain" };
  }
  if (reply.type === "daemon_update_accepted") return { kind: "done", value: reply.accepted };
  if (reply.type === "daemon_update_refused") return { kind: "refused", refusal: reply.refusal };
  throw new Error("Expected an accepted request or a refusal");
}

/** The durable record of a request, by its request ID or update ID; `null` while none exists. */
export async function reconcileDaemonUpdate(
  client: GupsClient,
  id: { requestId: string } | { updateId: string },
): Promise<DaemonUpdateRecord | null> {
  const reply = await client.call({
    type: "daemon_update_outcome",
    ...("requestId" in id ? { request_id: id.requestId } : { update_id: id.updateId }),
  });
  if (reply.type !== "daemon_update_outcome") throw new Error("Expected a daemon update outcome");
  return reply.outcome ?? null;
}

/** Publishes the update's record, then each change, and resolves once it is terminal or the
 * signal aborts. The daemon being replaced ends the watch; reconcile on the new one. */
export async function watchDaemonUpdate(
  client: GupsClient,
  updateId: string,
  signal: AbortSignal,
  publish: (record: DaemonUpdateRecord | null) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_daemon_update", update_id: updateId });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "daemon_update_state") throw new Error("Expected a daemon update state");
      const record = item.value.body.outcome ?? null;
      publish(record);
      if (record && record.status !== "requested") return;
    }
  } finally {
    signal.removeEventListener("abort", abort);
    await watch.cancel().catch(() => {});
  }
}
