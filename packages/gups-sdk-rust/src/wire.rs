// Code generated from the Gups wire contract. DO NOT EDIT.

use serde::{Deserialize, Serialize};

pub const SDK_VERSION: &str = "0.1.1-nightly.20261229.91";
pub const PROTOCOL_MINOR: u16 = 245;
pub const PROTOCOL_MAJOR: u16 = 6;
pub const MAX_FRAME: usize = 16777216;
pub const MAX_REQUEST: usize = 4194304;
pub const WS_PROTOCOL: &str = "gups.v1";

pub(crate) const DEFAULT_FEATURES: &[&str] = &[
    "providers.copilot.v1",
    "providers.copilot.reads.v1",
    "providers.copilot.parity.v1",
    "providers.antigravity.v1",
    "turns.receipts.v1",
    "wire.identity_strings.v1",
    "wire.identity_strings.v2",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Version {
    pub major: u16,
    pub minor: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Welcome {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub computer_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub core_head: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub core_schema: Option<i64>,
    pub environment: uuid::Uuid,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub environment_name: Option<String>,
    pub features: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub instance_id: Option<uuid::Uuid>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub machine: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub managed_by: Option<String>,
    pub max_frame_bytes: u64,
    pub max_request_bytes: u64,
    pub page_records: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub permissions: Option<Vec<String>>,
    pub protocol: Version,
    pub read_budget_bytes: u64,
    pub scopes: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub scratch_workspace_root: Option<String>,
    pub server: String,
    pub store_epoch: uuid::Uuid,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cursor {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub catalog_resume: Option<String>,
    pub environment: uuid::Uuid,
    pub sequence: u64,
    pub store_epoch: uuid::Uuid,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Position {
    pub id: uuid::Uuid,
    pub ordinal: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: uuid::Uuid,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lifecycle: Option<serde_json::Value>,
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ordinal: Option<u64>,
    pub root: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub scripts: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Thread {
    pub agent: ConversationAgent,
    pub id: uuid::Uuid,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lifecycle: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ordinal: Option<u64>,
    pub project: uuid::Uuid,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub usage: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConversationAgent {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub native_session: Option<serde_json::Value>,
    pub provider: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Message {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub author: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub created_at_ms: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub delegated_wake: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub details: Option<serde_json::Value>,
    pub id: uuid::Uuid,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inherited: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub native_item: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notice_title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ordinal: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub origin: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pull_request_wake: Option<serde_json::Value>,
    pub revision: u64,
    pub role: String,
    pub run: uuid::Uuid,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sign_in: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub streaming: Option<bool>,
    pub text: String,
    pub thread: uuid::Uuid,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updated_at_ms: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Snapshot {
    pub approvals: Vec<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub children: Option<serde_json::Value>,
    pub cursor: Cursor,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub elicitations: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub live_session: Option<serde_json::Value>,
    pub messages: Vec<Message>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub native_goal: Option<serde_json::Value>,
    pub projects: Vec<Project>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub provider_cleanup: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub questions: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub queue: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub queue_omitted: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub retained_session: Option<serde_json::Value>,
    pub runs: Vec<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub secret_requests: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sidebar: Option<serde_json::Value>,
    pub threads: Vec<Thread>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub turn_control: Option<serde_json::Value>,
    pub view: serde_json::Value,
    pub window: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Update {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub changes: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cursor: Option<Cursor>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub snapshot: Option<Snapshot>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub through: Option<Cursor>,
    pub r#type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandEnvelope {
    pub command: serde_json::Value,
    pub id: uuid::Uuid,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Receipt {
    pub command: uuid::Uuid,
    pub cursor: Cursor,
    pub outcome: CommandOutcome,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandOutcome {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub refusal: Option<serde_json::Value>,
    pub r#type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiError {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub action_refusal: Option<serde_json::Value>,
    pub code: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub device_renewal_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub document_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub environment_theme_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extension_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub issue_unavailable: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mcp_app_refusal: Option<serde_json::Value>,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub missing_feature: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub project_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pull_request_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub secret_request_failure: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub shutdown_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_control_refusal: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub terminal_open_refusal: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename = "create_conversation")]
pub struct CreateConversation {
    pub project: uuid::Uuid,
    pub provider: String,
    pub thread: uuid::Uuid,
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename = "rename_conversation")]
pub struct RenameConversation {
    pub expected_revision: u64,
    pub project: uuid::Uuid,
    pub thread: uuid::Uuid,
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename = "send_turn")]
pub struct SendTurn {
    pub checkpoint: String,
    pub execution: serde_json::Value,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_binding: Option<serde_json::Value>,
    pub message: uuid::Uuid,
    pub run: uuid::Uuid,
    pub text: String,
    pub thread: uuid::Uuid,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename = "stop")]
pub struct Stop {
    pub observed_run: uuid::Uuid,
    pub thread: uuid::Uuid,
}
