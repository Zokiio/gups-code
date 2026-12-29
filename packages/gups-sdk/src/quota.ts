import { QUOTA_ACCOUNT_FEATURE, QUOTA_ACCOUNT_MINOR } from "./generated/version";
import type { GupsClient } from "./client-core";
import type { AccountPlan, ClaudePlan, CodexPlan, ProviderKind, QuotaReport } from "./generated/protocol";

const CODEX_PLAN_LABELS: Record<CodexPlan, string> = {
  Free: "ChatGPT Free Subscription",
  Go: "ChatGPT Go Subscription",
  Plus: "ChatGPT Plus Subscription",
  Pro200: "ChatGPT Pro 200 Subscription",
  Pro100: "ChatGPT Pro 100 Subscription",
  Pro500: "ChatGPT Pro 500 Subscription",
  BusinessPremium: "ChatGPT Business Premium Subscription",
  Business: "ChatGPT Business Subscription",
  Enterprise: "ChatGPT Enterprise Subscription",
  Edu: "ChatGPT Edu Subscription",
};
const CLAUDE_PLAN_LABELS: Record<ClaudePlan, string> = {
  Free: "Claude Free Subscription",
  Pro: "Claude Pro Subscription",
  Max: "Claude Max Subscription",
  Ultra: "Claude Ultra Subscription",
  Team: "Claude Team Subscription",
  Enterprise: "Claude Enterprise Subscription",
};

/** The label T3 Code shows for the plan, as gupd's `AccountPlan::label` gives it. */
export function accountPlanLabel(plan: AccountPlan): string {
  return "Codex" in plan ? CODEX_PLAN_LABELS[plan.Codex] : CLAUDE_PLAN_LABELS[plan.Claude];
}

/** Reads the provider's quota. Its `account` is present only when this connection negotiated it and the provider reported some of it. */
export async function readQuota(client: GupsClient, provider: ProviderKind): Promise<QuotaReport> {
  const reply = await client.call({ type: "provider_quota", provider });
  if (reply.type !== "provider_quota" || reply.quota.provider !== provider) throw new Error("Expected the provider's quota");
  const { account } = reply.quota;
  if (account && (client.welcome.protocol.minor < QUOTA_ACCOUNT_MINOR || !client.welcome.features.includes(QUOTA_ACCOUNT_FEATURE))) throw new Error("Unnegotiated quota account");
  if (account?.plan && ("Codex" in account.plan ? "codex" : "claude") !== provider) throw new Error("Quota account names another provider's plan");
  return reply.quota;
}
