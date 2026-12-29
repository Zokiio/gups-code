import type { GupsClient } from "./client-core";
import type { DesktopUpdateEvent, DesktopUpdateRequest, DesktopUpdateResult } from "./generated/protocol";

/** A lost start reply is reconciled with status on the same request ID, never by starting again. */
export async function desktopUpdate(
  client: GupsClient,
  request: DesktopUpdateRequest,
  signal?: AbortSignal,
): Promise<DesktopUpdateResult> {
  const reply = await client.call({ type: "desktop_update", request }, signal);
  if (reply.type !== "desktop_update") throw new Error("Expected a desktop update result");
  return reply.result;
}

export async function watchDesktopUpdates(
  client: GupsClient,
  instanceId: string,
  currentVersion: string,
  signal: AbortSignal,
  handle: (event: DesktopUpdateEvent) => void | Promise<void>,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_desktop_updates", instance_id: instanceId, current_version: currentVersion });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  try {
    for await (const item of watch) {
      if (signal.aborted) return;
      if (item.frame !== "desktop_update_event") throw new Error("Expected a desktop update event");
      await handle(item.body.event);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    await watch.cancel().catch(() => {});
  }
}
