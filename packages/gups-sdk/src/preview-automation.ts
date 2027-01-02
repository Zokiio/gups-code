import type { GupsClient } from "./client-core";
import type { PreviewAutomationOutcome, PreviewHostCapabilities } from "./generated/protocol";

/** Attach once per connection. The first item supplies the host ID. Cancelling detaches it. */
export function previewHostAttach(client: GupsClient, capabilities: PreviewHostCapabilities) {
  return client.call({ type: "preview_host_attach", capabilities });
}

export async function previewHostRespond(client: GupsClient, requestId: string, outcome: PreviewAutomationOutcome) {
  const reply = await client.call({ type: "preview_host_respond", request_id: requestId, outcome });
  if (reply.type !== "preview_host_responded") throw new Error("Expected preview response acknowledgement");
}
