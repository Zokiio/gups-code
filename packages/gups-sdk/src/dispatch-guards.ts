import type { FileContexts, ProviderKind, TurnInputCapabilities } from "./generated/protocol";
import type { Submitted } from "./submissions";

/**
 * gupd refused a steer or a promotion into one because the provider cannot steer (GitHub Copilot).
 * The refusal is final: nothing was delivered, and the command is not resent.
 */
export const refusedSteer = (submitted: Submitted) =>
  submitted.state === "receipted" && submitted.receipt.outcome.type === "queue_action_refused" && submitted.receipt.outcome.reason === "steer_unsupported";

/**
 * Whether gupd would admit a turn carrying `context` for the thread's provider, checked before a
 * restart stops the active turn: an older plain-text peer (a Copilot without parity, or a provider
 * whose capabilities say no) would refuse the replacement only after the stop, so the restart is
 * never sent and the active run stays untouched.
 */
export function acceptsTurnContext(input: {
  provider: ProviderKind;
  capabilities: TurnInputCapabilities | null | undefined;
  context: Pick<FileContexts, "attachments" | "files" | "reply" | "terminals">;
  /** The connection negotiated Copilot parity (`providers.copilot.parity.v1`). */
  copilotParity: boolean;
}): boolean {
  if (input.provider === "copilot" && !input.copilotParity) return false;
  const { capabilities, context } = input;
  const hasAttachments = (context.attachments?.length ?? 0) > 0;
  const hasFileContext = context.files.length > 0 || context.reply != null || (context.terminals?.length ?? 0) > 0;
  return !(hasAttachments && capabilities?.send_attachments === false) &&
    !(hasFileContext && capabilities?.send_file_context === false);
}
