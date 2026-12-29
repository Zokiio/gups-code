import type { GupsClient } from "./client-core";
import type { ProviderActionTarget, ProviderCreditObservation, ProviderCreditQuote, ProviderActionPlan } from "./generated/protocol";

/** Reads fresh account-bound choices from gupd. Quota counts cannot authorize a spend. */
export async function readProviderCreditQuote(client: GupsClient, target: ProviderActionTarget): Promise<ProviderCreditQuote> {
  const reply = await client.call({ type: "provider_credit_quote", target });
  if (reply.type !== "provider_credit_quote") throw new Error("Expected provider credit quote");
  return reply.quote;
}

/** Prepare before confirmation. Preserve the quote unchanged and inspect `refusal` and affected owners.
 * After consent, submit one provider_action command with caller-owned command and operation IDs.
 * Reconcile lost replies through provider_action_receipt and provider_action_operation; never auto-replay.
 */
export async function planProviderCreditReset(client: GupsClient, target: ProviderActionTarget, credit: ProviderCreditObservation): Promise<ProviderActionPlan> {
  const observation = await client.call({ type: "provider_action_observation", target });
  if (observation.type !== "provider_action_observation") throw new Error("Expected provider action observation");
  const reply = await client.call({ type: "provider_action_plan", observed: observation.observed, action: { kind: "consume_credit", observed: credit } });
  if (reply.type !== "provider_action_plan") throw new Error("Expected provider action plan");
  return reply.plan;
}
