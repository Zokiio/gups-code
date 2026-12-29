import type { GupsClient } from "./client-core";
import type { Call } from "./generated/protocol";

export type OtlpEndpointCheckInput = Omit<Extract<Call, { type: "check_otlp_endpoint" }>, "type">;

export function observabilityCapabilities(client: GupsClient) {
  const negotiated = client.observabilityNegotiated();
  const permissions = client.welcome.permissions;
  const admin = permissions?.includes("daemon.admin") ?? false;
  return {
    diagnostics: negotiated && (admin || (permissions?.includes("diagnostics.read") ?? false)),
    otlpEndpointCheck: negotiated && admin,
  };
}

export async function observabilityStatus(client: GupsClient) {
  const reply = await client.call({ type: "observability_status" });
  if (reply.type !== "observability_status") throw new Error("Expected observability status");
  return reply.status;
}

export async function checkOtlpEndpoint(client: GupsClient, input: OtlpEndpointCheckInput) {
  const reply = await client.call({ type: "check_otlp_endpoint", ...input });
  if (reply.type !== "check_otlp_endpoint") throw new Error("Expected OTLP endpoint check result");
  return reply.result;
}

export async function traceDiagnostics(client: GupsClient) {
  const reply = await client.call({ type: "trace_diagnostics" });
  if (reply.type !== "trace_diagnostics") throw new Error("Expected trace diagnostics");
  return reply.result;
}
