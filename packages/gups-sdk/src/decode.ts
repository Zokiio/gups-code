import Ajv from "ajv";
import schema from "./generated/schema.json";
import type { ClientFrame, ServerFrame, SshState, TunnelResponse } from "./generated/protocol";
import { safeNumbers, type FrameCodec } from "./codec-lite";
export { safeNumbers };
const ajv = new Ajv({ strict: false, allErrors: false, validateFormats: false });
ajv.addSchema(schema, "protocol");
const server = ajv.compile<ServerFrame>({ $ref: "protocol#/definitions/ServerFrame" });
const client = ajv.compile<ClientFrame>({ $ref: "protocol#/definitions/ClientFrame" });
// The daemon refuses a malformed id while decoding the frame, which ends the whole connection;
// settle calls have their ids checked here instead, refusing only the one request unsent.
const uuid = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{32})$/i;
const formats = new Ajv({ strict: false, allErrors: false, formats: { uuid, uint64: true } });
const settleCall = formats.compile({ definitions: schema.definitions, $ref: "#/definitions/SettleCall" });
export function decodeServer(value: unknown): ServerFrame {
  safeNumbers(value);
  if (!server(value)) throw new Error("Invalid server frame: " + ajv.errorsText(server.errors));
  return value;
}
export function checkClient(value: unknown): asserts value is ClientFrame {
  safeNumbers(value);
  if (!client(value)) throw new Error("Invalid client frame: " + ajv.errorsText(client.errors));
  if (value.frame === "call" && value.body.call.type === "settle" && !settleCall(value.body.call.call)) {
    throw new Error("Invalid settle call: " + formats.errorsText(settleCall.errors));
  }
  if (
    value.frame === "call" &&
    value.body.call.type === "workspace" &&
    (value.body.call.call.type === "edit_file" || value.body.call.call.type === "file_write_receipt")
  ) {
    const call = value.body.call.call;
    if (!uuid.test(call.id) || !uuid.test(call.store) || !uuid.test(call.project)) {
      throw new Error(`Invalid ${call.type} call: project, id, and store must be UUIDs`);
    }
  }
}

export const strictCodec: FrameCodec = {
  decodeServer,
  checkClient,
};

const sshState = ajv.compile<SshState>({ $ref: "protocol#/definitions/SshState" });

export function isSshState(value: unknown): value is SshState {
  return sshState(value);
}

const tunnelResponse = ajv.compile<TunnelResponse>({ $ref: "protocol#/definitions/TunnelResponse" });

export function decodeTunnelResponse(value: unknown): TunnelResponse {
  safeNumbers(value);
  if (!tunnelResponse(value)) throw new Error("Invalid tunnel response: " + ajv.errorsText(tunnelResponse.errors));
  return value;
}
