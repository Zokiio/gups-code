import { USAGE_PRICING_MAX_MODELS } from "./generated/version";
import type { GupsClient } from "./client-core";
import type { UsagePricing } from "./generated/protocol";

/** The key a rate is returned under, as T3's `lookupRate` normalizes a model. */
export function usageRateKey(model: string): string {
  const key = model.trim().toLowerCase();
  const bracket = key.indexOf("[");
  return bracket === -1 ? key : key.slice(0, bracket);
}

/**
 * Rates for `models` (deduplicated; at most 256). Models without a rate are absent from
 * `rates`, never zero. `refresh` refetches unless gupd fetched within the last minute.
 */
export async function readUsagePricing(client: GupsClient, request: { readonly models: readonly string[]; readonly refresh?: boolean }): Promise<UsagePricing> {
  const models = [...new Set(request.models)];
  if (models.length > USAGE_PRICING_MAX_MODELS) throw new Error(`At most ${USAGE_PRICING_MAX_MODELS} models per pricing read`);
  const reply = await client.call({ type: "provider_usage_pricing", refresh: request.refresh ?? false, models });
  if (reply.type !== "provider_usage_pricing") throw new Error("Expected usage pricing");
  return reply.pricing;
}
