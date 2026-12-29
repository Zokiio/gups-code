"""Generate native SDK models from the verified Gups contract."""
import json
from pathlib import Path
import re
import subprocess

GO = Path("packages/gups-sdk-go")
RUST = Path("packages/gups-sdk-rust")
MODELS = ("Version", "Welcome", "Cursor", "Position", "Project", "Thread", "ConversationAgent",
          "Message", "Snapshot", "Update", "CommandEnvelope", "Receipt", "CommandOutcome", "ApiError")
COMMANDS = ("create_conversation", "rename_conversation", "send_turn", "stop")
STRINGS = {"ProviderKind", "CheckpointRequirement", "Permission", "Scope2", "Role", "ErrorCode"}
RAW = ("json.RawMessage", "serde_json::Value")


def types(node):
    if "anyOf" in node:
        options = [v for v in node["anyOf"] if v.get("type") != "null"]
        return types(options[0]) if len(options) == 1 else RAW
    if "$ref" in node:
        name = node["$ref"].split("/")[-1]
        if name in MODELS:
            return name, name
        return ("string", "String") if name in STRINGS else RAW
    kind = node.get("type")
    if isinstance(kind, list):
        kind = next(t for t in kind if t != "null")
    if kind == "array":
        go, rs = types(node["items"])
        return "[]" + go, f"Vec<{rs}>"
    if kind == "integer":
        return {"uint16": ("uint16", "u16"), "uint64": ("uint64", "u64"),
                "uint": ("uint64", "u64"), "int64": ("int64", "i64")}[node["format"]]
    if kind == "string":
        return "string", "uuid::Uuid" if node.get("format") == "uuid" else "String"
    return ("bool", "bool") if kind == "boolean" else RAW


def camel(field):
    return "".join(part.upper() if part in ("id", "sdk", "ws") else part.title() for part in field.split("_"))


def models(schema, version, release):
    definitions = json.loads(schema)["definitions"]
    source = version.decode()
    constants = dict(re.findall(r"^export const (\w+) = (.+);$", source, re.M))
    slots = re.search(r"REGISTERED_MINORS: readonly number\[\] = (\[.*?\]);", source, re.S)[1]
    minor = max(map(int, re.findall(r"^\s+(\d+),$", slots, re.M)))
    banner = "// Code generated from the Gups wire contract. DO NOT EDIT.\n"
    go = [banner, 'package gups\n\nimport "encoding/json"\n']
    rs = [banner, 'use serde::{Deserialize, Serialize};\n']
    for name, val, kind in [
        ("SDK_VERSION", release, "&str"), ("PROTOCOL_MINOR", minor, "u16"),
        ("PROTOCOL_MAJOR", int(constants["PROTOCOL_MAJOR"]), "u16"),
        ("MAX_FRAME", int(constants["DEFAULT_MAX_FRAME_BYTES"]), "usize"),
        ("MAX_REQUEST", int(constants["DEFAULT_MAX_REQUEST_BYTES"]), "usize"),
        ("WS_PROTOCOL", json.loads(constants["WS_SUBPROTOCOL"]), "&str"),
    ]:
        go.append(f"const {camel(name.lower())} = {json.dumps(val)}")
        rs.append(f"pub const {name}: {kind} = {json.dumps(val)};")
    features = ["COPILOT", "COPILOT_READS", "COPILOT_PARITY", "ANTIGRAVITY",
                "TURN_RECEIPTS", "IDENTITY_STRINGS", "IDENTITY_STRINGS_V2"]
    names = [json.loads(constants[name + "_FEATURE"]) for name in features]
    go.append("\nvar defaultFeatures = []string{\n" + "".join(f"  {json.dumps(n)},\n" for n in names) + "}")
    rs.append("\npub(crate) const DEFAULT_FEATURES: &[&str] = &[\n" +
              "".join(f"    {json.dumps(n)},\n" for n in names) + "];")
    commands = {v["properties"]["type"]["const"]: v for v in definitions["Command"]["oneOf"]}
    tags = {camel(tag): tag for tag in COMMANDS}
    for name in (*MODELS, *tags):
        command = tags.get(name)
        model = commands[command] if command else definitions[name]
        variants = model.get("oneOf", [model])
        required = set.intersection(*(set(v["required"]) for v in variants))
        fields = {}
        for variant in variants:
            for field, node in variant["properties"].items():
                if not re.fullmatch("[a-z][a-z0-9_]*", field):
                    raise ValueError(f"Unexpected field in {name}")
                pair = types(node)
                fields[field] = pair if fields.get(field, pair) == pair else RAW
        go.append(f"\ntype {name} struct {{")
        rs.append("\n#[derive(Debug, Clone, Serialize, Deserialize)]")
        if command:
            del fields["type"]
            rs.append(f'#[serde(tag = "type", rename = "{command}")]')
        rs.append(f"pub struct {name} {{")
        for field, (gt, rt) in sorted(fields.items()):
            tag = field
            if field not in required:
                if gt != "json.RawMessage" and not gt.startswith("[]"):
                    gt = "*" + gt
                rt = f"Option<{rt}>"
                tag += ",omitempty"
                rs.append('    #[serde(skip_serializing_if = "Option::is_none")]')
            go.append(f'{camel(field)} {gt} `json:"{tag}"`')
            rs.append(f'    pub {"r#" if field == "type" else ""}{field}: {rt},')
        go.append("}")
        rs.append("}")
        if command:
            go.extend([f"\nfunc (cmd {name}) Envelope(id string) (CommandEnvelope,error) {{",
                       f'raw,err:=json.Marshal(struct{{Type string `json:"type"`; {name}}}{{"{command}",cmd}})',
                       'return CommandEnvelope{ID:id,Command:raw},err', '}'])
    formatted = subprocess.run(["gofmt"], input="\n".join(go).encode(), stdout=subprocess.PIPE, check=True)
    return {GO / "wire.go": formatted.stdout, RUST / "src/wire.rs": ("\n".join(rs)+"\n").encode()}


def generate(files, release):
    result = models(files["src/generated/schema.json"], files["src/generated/version.ts"], release)
    for name, prefix in [("Cargo.toml", "[package]"), ("Cargo.lock", 'name = "gups-sdk"')]:
        path = RUST / name
        text, count = re.subn(r'(' + re.escape(prefix) + r'\n(?:name = "gups-sdk"\n)?version = ")[^"]+"',
                              lambda m: m[1]+release+'"', path.read_text(), count=1)
        if count != 1:
            raise ValueError(f"Missing package version in {name}")
        result[path] = text.encode()
    return result


if __name__ == "__main__":
    sdk = Path("packages/gups-sdk")
    inputs = {f"src/generated/{name}": (sdk / "src/generated" / name).read_bytes()
              for name in ("schema.json", "version.ts")}
    for path, data in generate(inputs, json.loads((sdk / "package.json").read_text())["version"]).items():
        path.write_bytes(data)
