import type { GupsClient } from "./client-core";

/**
 * Names the environment on every device and resolves to the stored name. `null`, or a name
 * that trims to nothing, gives it its machine's name again. After a lost reply the outcome is
 * unknown: watch the name before another explicit write.
 */
export async function setEnvironmentName(client: GupsClient, name: string | null): Promise<string | null> {
  const reply = await client.call({ type: "set_environment_name", name });
  if (reply.type !== "environment_name") throw new Error("Expected environment name reply");
  return reply.name ?? null;
}

/** Publishes the current name, then each change; `null` is the machine's name. Intermediate
 * names may be skipped. Aborting resolves and cancels the watch. */
export async function watchEnvironmentName(
  client: GupsClient,
  signal: AbortSignal,
  publish: (name: string | null) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_environment_name" });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  // A synchronous transport can abort while sending the watch request.
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "environment_name") throw new Error("Expected environment name");
      publish(item.value.body.name ?? null);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await watch.cancel().catch(() => {});
    else await watch.cancel();
  }
}
