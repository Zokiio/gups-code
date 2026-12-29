import type { GupsClient } from "./client-core";
import type {
  Call,
  ProviderLaunchArgumentsResult,
  InstanceBinding,
  ProviderInstallResult,
  ProviderInstanceResult,
  ProviderInstanceSpec,
} from "./generated/protocol";
export type { ProviderLaunchArgumentsRefusal, ProviderLaunchArgumentsResult } from "./generated/protocol";

type InstanceCall = Extract<Call, {
  type: "provider_instance_check" | "provider_instance_state" | "create_provider_instance"
    | "update_provider_instance" | "remove_provider_instance";
}>;

async function instanceCall(client: GupsClient, call: InstanceCall): Promise<ProviderInstanceResult> {
  const reply = await client.call(call);
  if (reply.type !== "provider_instance_result") throw new Error("Expected provider instance result");
  return reply.result;
}

export function checkProviderInstance(client: GupsClient, spec: ProviderInstanceSpec) {
  return instanceCall(client, { type: "provider_instance_check", spec });
}

export function readProviderInstanceState(client: GupsClient, binding: InstanceBinding) {
  return instanceCall(client, { type: "provider_instance_state", binding });
}

export function createProviderInstance(client: GupsClient, spec: ProviderInstanceSpec) {
  return instanceCall(client, { type: "create_provider_instance", spec });
}

export function updateProviderInstance(
  client: GupsClient,
  request: Omit<Extract<InstanceCall, { type: "update_provider_instance" }>, "type">,
) {
  return instanceCall(client, { type: "update_provider_instance", ...request });
}

export function removeProviderInstance(
  client: GupsClient,
  request: Omit<Extract<InstanceCall, { type: "remove_provider_instance" }>, "type">,
) {
  return instanceCall(client, { type: "remove_provider_instance", ...request });
}

type ProviderLaunchArgumentsCall = Extract<Call, {
  type: "provider_launch_arguments" | "update_provider_launch_arguments";
}>;

async function providerLaunchArgumentsCall(
  client: GupsClient,
  call: ProviderLaunchArgumentsCall,
): Promise<ProviderLaunchArgumentsResult> {
  const reply = await client.call(call);
  if (reply.type !== "provider_launch_arguments_result") {
    throw new Error("Expected Provider launch arguments result");
  }
  return reply.result;
}

export function readProviderLaunchArguments(client: GupsClient, binding: InstanceBinding) {
  return providerLaunchArgumentsCall(client, { type: "provider_launch_arguments", binding });
}

/** Save once. After an uncertain outcome, read the current settings and revision. */
export function updateProviderLaunchArguments(
  client: GupsClient,
  binding: InstanceBinding,
  expectedRevision: number,
  launchArgs: string,
) {
  return providerLaunchArgumentsCall(client, {
    type: "update_provider_launch_arguments",
    binding,
    expected_revision: expectedRevision,
    launch_args: launchArgs,
  });
}

type InstallCall = Extract<Call, {
  type: "plan_provider_install" | "start_provider_install" | "provider_install_operation"
    | "cancel_provider_install" | "remove_provider_installation";
}>;

async function installCall(client: GupsClient, call: InstallCall): Promise<ProviderInstallResult> {
  const reply = await client.call(call);
  if (reply.type !== "provider_install_result") throw new Error("Expected provider install result");
  return reply.result;
}

export function planProviderInstall(client: GupsClient, binding: InstanceBinding) {
  return installCall(client, { type: "plan_provider_install", binding });
}

/** Start once. After uncertainty, read the operation ID returned in the plan. */
export function startProviderInstall(
  client: GupsClient,
  request: Omit<Extract<InstallCall, { type: "start_provider_install" }>, "type">,
) {
  return installCall(client, { type: "start_provider_install", ...request });
}

export function readProviderInstallOperation(
  client: GupsClient,
  request: Omit<Extract<InstallCall, { type: "provider_install_operation" }>, "type">,
) {
  return installCall(client, { type: "provider_install_operation", ...request });
}

export function cancelProviderInstall(
  client: GupsClient,
  request: Omit<Extract<InstallCall, { type: "cancel_provider_install" }>, "type">,
) {
  return installCall(client, { type: "cancel_provider_install", ...request });
}

export function removeProviderInstallation(client: GupsClient, binding: InstanceBinding) {
  return installCall(client, { type: "remove_provider_installation", binding });
}
