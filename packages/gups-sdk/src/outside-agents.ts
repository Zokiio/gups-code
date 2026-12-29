import type { GupsClient } from "./client-core";
import type { OutsideApproval, OutsideAuthorization, OutsideDecision, OutsideRedirect } from "./generated/protocol";

export async function outsideAgentEndpoint(client: GupsClient, signal?: AbortSignal): Promise<string | null> {
  const reply = await client.call({ type: "outside_agent_endpoint" }, signal);
  if (reply.type !== "outside_agent_endpoint") throw new Error("Expected outside agent endpoint reply");
  return reply.url ?? null;
}

export async function revokeOtherOutsideAgents(client: GupsClient): Promise<number> {
  const reply = await client.call({ type: "revoke_other_outside_agents" });
  if (reply.type !== "other_outside_agents_revoked") throw new Error("Expected outside agent revocation reply");
  return reply.count;
}

export class OutsideApprovalError extends Error {
  constructor(message: string, readonly reload: boolean) {
    super(message);
  }
}

async function consentPost<T>(route: "approval" | "decision", input: OutsideAuthorization | OutsideDecision, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/oauth/mcp/${route}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "strict-origin",
    body: JSON.stringify(input),
    signal,
  });
  const result = await response.json().catch(() => null);
  if (response.ok && result) return result as T;
  if (response.status === 429) throw new OutsideApprovalError("Too many attempts. Wait a moment and try again.", false);
  if (typeof result?.message === "string") throw new OutsideApprovalError(result.message, result.reload === true);
  throw new Error(`The environment answered ${response.status}`);
}

export function readOutsideApproval(authorization: OutsideAuthorization, signal: AbortSignal): Promise<OutsideApproval | OutsideRedirect> {
  return consentPost("approval", authorization, signal);
}

export function decideOutsideApproval(decision: OutsideDecision, signal: AbortSignal): Promise<OutsideRedirect> {
  return consentPost("decision", decision, signal);
}
