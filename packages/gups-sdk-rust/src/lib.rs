//! Async client for Gups Code. A watch owns its connection until cancelled or dropped.
mod transport;
mod wire;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::path::Path;
use tokio::io::{AsyncRead, AsyncWrite};
use transport::Transport;
pub use uuid::Uuid;
pub use wire::*;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(transparent)]
    Io(#[from] std::io::Error),
    #[error(transparent)]
    Json(#[from] serde_json::Error),
    #[error("websocket connection failed or closed")]
    WebSocket,
    #[error("invalid or incompatible Gups frame")]
    Protocol,
    #[error("daemon refused the request: {0:?}")]
    Refused(Box<ApiError>),
    #[error("different environment or store epoch")]
    StoreChanged,
    #[error("missing feature {0}")]
    MissingFeature(&'static str),
    #[error("watch ended: {0}")]
    End(Value),
    #[error("unknown outcome for command {id}: {source}")]
    Uncertain {
        scope: Scope,
        id: Uuid,
        source: Box<Error>,
    },
}

#[derive(Default)]
pub struct Options {
    pub client: String,
    pub required: Vec<String>,
    pub supported: Vec<String>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Scope {
    pub environment: Uuid,
    pub store_epoch: Uuid,
}

#[derive(Debug, Deserialize)]
pub struct Page<T> {
    pub cursor: Cursor,
    pub items: Vec<T>,
    pub next_before: Option<Position>,
    pub runs: Option<Vec<Value>>,
    pub subagents: Option<Vec<Value>>,
}

impl CommandEnvelope {
    pub fn new(id: Uuid, command: impl Serialize) -> Result<Self, Error> {
        Ok(Self {
            id,
            command: serde_json::to_value(command)?,
        })
    }
}

pub struct Client {
    transport: Option<Transport>,
    welcome: Welcome,
    id: u64,
}

impl Client {
    pub async fn local(home: impl AsRef<Path>, options: Options) -> Result<Self, Error> {
        Self::handshake(Transport::local(home.as_ref()).await?, options).await
    }

    /// Use a paired web session token over wss://host/ws.
    pub async fn remote(endpoint: &str, token: &str, options: Options) -> Result<Self, Error> {
        Self::handshake(Transport::remote(endpoint, token).await?, options).await
    }

    /// Takes ownership of an already authenticated length-prefixed connection.
    pub async fn connect<T: AsyncRead + AsyncWrite + Unpin + Send + 'static>(
        io: T,
        options: Options,
    ) -> Result<Self, Error> {
        Self::handshake(Transport::Stream(Box::new(io)), options).await
    }
    async fn handshake(mut transport: Transport, mut options: Options) -> Result<Self, Error> {
        if options.client.is_empty() {
            options.client = format!("gups-rust/{SDK_VERSION}")
        }
        options
            .supported
            .extend(DEFAULT_FEATURES.iter().map(|name| name.to_string()));
        options.supported.extend(options.required.iter().cloned());
        let hello = json!({
            "frame": "hello",
            "body": {
                "protocol": {"major": PROTOCOL_MAJOR, "minor": PROTOCOL_MINOR},
                "client": options.client,
                "supported_features": options.supported,
                "required_features": options.required
            }
        });
        let data = serde_json::to_vec(&hello)?;
        if data.len() > MAX_REQUEST {
            return Err(Error::Protocol);
        }
        transport.send(data).await?;
        let mut frame: Value = serde_json::from_slice(&transport.read(MAX_FRAME).await?)?;
        match frame["frame"].as_str() {
            Some("refused") => {
                return Err(Error::Refused(serde_json::from_value(
                    frame["body"]["error"].take(),
                )?));
            }
            Some("welcome") => {}
            _ => return Err(Error::Protocol),
        }
        let welcome: Welcome = serde_json::from_value(frame["body"].take())?;
        if welcome.protocol.major != PROTOCOL_MAJOR
            || welcome.max_frame_bytes == 0
            || welcome.max_request_bytes == 0
            || options
                .required
                .iter()
                .any(|f| !welcome.features.contains(f))
        {
            return Err(Error::Protocol);
        }
        Ok(Self {
            transport: Some(transport),
            welcome,
            id: 0,
        })
    }

    pub fn welcome(&self) -> &Welcome {
        &self.welcome
    }

    pub fn scope(&self) -> Scope {
        Scope {
            environment: self.welcome.environment,
            store_epoch: self.welcome.store_epoch,
        }
    }
    fn owns(&self, cursor: &Cursor) -> bool {
        cursor.environment == self.welcome.environment
            && cursor.store_epoch == self.welcome.store_epoch
    }
    fn request(&mut self, call: Value) -> Result<Vec<u8>, Error> {
        self.id += 1;
        let data = serde_json::to_vec(&json!({"frame":"call","body":{"id":self.id,"call":call}}))?;
        if data.len() as u64 > self.welcome.max_request_bytes.min(MAX_REQUEST as u64) {
            return Err(Error::Protocol);
        }
        Ok(data)
    }

    async fn receive(&mut self, request: Option<Vec<u8>>, expect: &str) -> Result<Value, Error> {
        // Cancelling this future drops the transport, including any partially read frame.
        let mut t = self.transport.take().ok_or(Error::Protocol)?;
        if let Some(data) = request {
            t.send(data).await?
        }
        let mut frame: Value = serde_json::from_slice(
            &t.read(self.welcome.max_frame_bytes.min(MAX_FRAME as u64) as usize)
                .await?,
        )?;
        if frame["body"]["id"].as_u64() != Some(self.id) {
            return Err(Error::Protocol);
        }
        match frame["frame"].as_str() {
            Some("error") => {
                let err: Box<ApiError> = serde_json::from_value(frame["body"]["error"].take())?;
                self.transport = Some(t);
                return Err(Error::Refused(err));
            }
            Some("end") if expect == "item" => {
                return Err(Error::End(frame["body"]["reason"].take()));
            }
            Some(kind) if kind == expect => {}
            _ => return Err(Error::Protocol),
        }
        let field = if expect == "item" { "update" } else { "reply" };
        let body = frame["body"][field].take();
        if !body["type"].is_string() {
            return Err(Error::Protocol);
        }
        self.transport = Some(t);
        Ok(body)
    }

    /// Execute a unary call. No automatic retries.
    pub async fn call(&mut self, call: Value) -> Result<Value, Error> {
        let req = self.request(call)?;
        self.receive(Some(req), "reply").await
    }
    async fn page<T: serde::de::DeserializeOwned>(
        &mut self,
        kind: &str,
        thread: Option<Uuid>,
        before: Option<&Position>,
        limit: usize,
    ) -> Result<Page<T>, Error> {
        let mut call = json!({"type":kind,"before":before,"limit":limit});
        if let Some(thread) = thread {
            call["thread"] = json!(thread)
        }
        let mut reply = self.call(call).await?;
        if reply["type"] != kind {
            return Err(Error::Protocol);
        }
        let page: Page<T> = serde_json::from_value(reply["page"].take())?;
        if !self.owns(&page.cursor) {
            return Err(Error::StoreChanged);
        }
        Ok(page)
    }

    pub async fn projects(
        &mut self,
        before: Option<&Position>,
        limit: usize,
    ) -> Result<Page<Project>, Error> {
        self.page("projects", None, before, limit).await
    }

    pub async fn threads(
        &mut self,
        before: Option<&Position>,
        limit: usize,
    ) -> Result<Page<Thread>, Error> {
        self.page("threads", None, before, limit).await
    }

    pub async fn history(
        &mut self,
        thread: Uuid,
        before: Option<&Position>,
        limit: usize,
    ) -> Result<Page<Message>, Error> {
        self.page("history", Some(thread), before, limit).await
    }

    fn checked_receipt(
        &self,
        mut reply: Value,
        kind: &str,
        id: Uuid,
    ) -> Result<Option<Receipt>, Error> {
        if reply["type"] != kind {
            return Err(Error::Protocol);
        }
        if kind == "receipt" && reply["receipt"].is_null() {
            return Ok(None);
        }
        let receipt: Receipt = serde_json::from_value(reply["receipt"].take())?;
        if receipt.command != id || !self.owns(&receipt.cursor) || receipt.outcome.r#type.is_empty()
        {
            return Err(Error::Protocol);
        }
        Ok(Some(receipt))
    }

    /// Submit once. Persist the scope and original envelope before awaiting.
    pub async fn submit(&mut self, env: &CommandEnvelope) -> Result<Receipt, Error> {
        let result = self
            .call(json!({"type":"submit","command":env}))
            .await
            .and_then(|reply| self.checked_receipt(reply, "submitted", env.id))
            .and_then(|r| r.ok_or(Error::Protocol));
        match result {
            Err(Error::Refused(e)) if e.code != "outcome_unknown" => Err(Error::Refused(e)),
            Err(source) => Err(Error::Uncertain {
                scope: self.scope(),
                id: env.id,
                source: Box::new(source),
            }),
            Ok(receipt) => Ok(receipt),
        }
    }

    /// Reconcile the original command without resubmitting it.
    pub async fn receipt(
        &mut self,
        scope: Scope,
        env: &CommandEnvelope,
    ) -> Result<Option<Receipt>, Error> {
        if scope != self.scope() {
            return Err(Error::StoreChanged);
        }
        let cmd = &env.command;
        let kind = match cmd["type"].as_str().ok_or(Error::Protocol)? {
            "start_queued_turn"
            | "promote_queued_turn"
            | "restart_turn"
            | "acknowledge_restart_cleanup" => "queue_action_receipt",
            "fork_thread" => "history_receipt",
            "switch_provider" => "provider_selection_receipt",
            "set_runtime_policy" => "policy_receipt",
            "provider_action" => {
                let action = &cmd["plan"]["action"];
                if !action["request"].is_null()
                    && matches!(
                        action["kind"].as_str(),
                        Some("mcp_call" | "set_app_context" | "upload_feedback")
                    )
                {
                    "provider_interactive_read"
                } else {
                    "provider_action_receipt"
                }
            }
            "send_turn"
            | "send"
            | "send_with_checkpoint"
            | "send_file_context"
            | "send_provider_turn"
            | "send_content_turn"
            | "recover_content_goal"
            | "continue_run"
            | "dismiss_question" => "tr",
            "enqueue_turn" | "enqueue_file_context" if !cmd["expected_binding"].is_null() => "tr",
            "steer" if !cmd["context"].is_null() => "tr",
            "answer_question" if !cmd["message_turn"].is_null() => "tr",
            _ => "receipt",
        };
        let request = match kind {
            "tr" => {
                if self.welcome.protocol.minor < 1
                    || !self
                        .welcome
                        .features
                        .iter()
                        .any(|f| f == "turns.receipts.v1")
                {
                    return Err(Error::MissingFeature("turns.receipts.v1"));
                }
                json!({"type":kind,"e":[env.id,cmd]})
            }
            "provider_interactive_read" => {
                json!({"type":kind,"request":{"kind":"receipt","command":env}})
            }
            "receipt" => json!({"type":kind,"command":env.id}),
            _ => json!({"type":kind,"command":env}),
        };
        let reply = self.call(request).await?;
        self.checked_receipt(reply, "receipt", env.id)
    }

    /// Use None for the catalog. The first next() starts the subscription.
    pub fn watch(mut self, thread: Option<Uuid>, after: Option<&Cursor>) -> Result<Watch, Error> {
        if after.is_some_and(|c| !self.owns(c)) {
            return Err(Error::StoreChanged);
        }
        let view = thread.map_or(json!("catalog"), |id| json!({"thread":id}));
        let first = self.request(json!({"type":"watch","view":view,"after":after}))?;
        Ok(Watch {
            client: self,
            first: Some(first),
        })
    }
}
pub struct Watch {
    client: Client,
    first: Option<Vec<u8>>,
}
impl Watch {
    pub async fn next(&mut self) -> Result<Update, Error> {
        let data = self.client.receive(self.first.take(), "item").await?;
        let update: Update = serde_json::from_value(data)?;
        let cursor = match update.r#type.as_str() {
            "reset" | "catalog_page" => update.snapshot.as_ref().map(|s| &s.cursor),
            "catalog_pages_end" => update.cursor.as_ref(),
            "changes" if update.changes.is_some() => update.through.as_ref(),
            _ => None,
        }
        .ok_or(Error::Protocol)?;
        if !self.client.owns(cursor) {
            return Err(Error::StoreChanged);
        }
        Ok(update)
    }

    pub async fn cancel(mut self) -> Result<(), Error> {
        if self.first.is_none()
            && let Some(mut transport) = self.client.transport.take()
        {
            let data = serde_json::to_vec(&json!({"frame":"cancel","body":{"id":self.client.id}}))?;
            transport.send(data).await?;
        }
        Ok(())
    }
}
