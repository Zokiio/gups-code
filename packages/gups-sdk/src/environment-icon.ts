import type { GupsClient } from "./client-core";
import type { EnvironmentMachine, MachineKind } from "./generated/protocol";

export async function setEnvironmentIcon(client: GupsClient, icon: MachineKind | null): Promise<EnvironmentMachine> {
  const reply = await client.call({ type: "set_environment_icon", icon });
  if (reply.type !== "environment_machine") throw new Error("Expected environment machine reply");
  return reply.machine;
}

/** Publishes the initial machine and subsequent changes until cancelled. */
export async function watchEnvironmentMachine(
  client: GupsClient,
  signal: AbortSignal,
  publish: (machine: EnvironmentMachine) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_environment_machine" });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  // A synchronous transport can abort while sending the watch request.
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "environment_machine") throw new Error("Expected environment machine");
      publish(item.value.body.machine);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await watch.cancel().catch(() => {});
    else await watch.cancel();
  }
}
