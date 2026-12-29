# Gups Code SDK for Rust

Add the crate to your Rust 2024 application and commit the resolved revision in `Cargo.lock`.

```toml
[dependencies]
gups-sdk = { git = "https://github.com/Zokiio/gups-code.git", branch = "releases" }
tokio = { version = "1", features = ["macros", "rt"] }
```

The [catalog example](examples/catalog.rs) lists all projects using an existing test daemon.
Run it from this directory with `GUPS_HOME=/path/to/test-home cargo run --locked --example catalog`.

## Connect and read

- `Client::local(home, options)` opens a Unix socket or Windows named pipe. Use a trusted, owner-only daemon home.
- `Client::remote("wss://host/ws", token, options)` uses a paired web session. Supply the token separately from the URL. Keep it out of logs. If your application enables multiple rustls providers, select one before connecting.
- `Client::connect(stream, options)` accepts an already authenticated Tokio stream carrying length-prefixed frames.

Use `Options::default()` or specify `required` and `supported` features. Inspect
`client.welcome()` for the negotiated protocol, server features and limits.
The client accepts one call at a time. Open a separate connection for concurrent calls.
Dropping an in-flight request closes the transport. Reconnect before making another call.

`projects`, `threads` and `history` take a page size. Pass `None` for the first position
and follow `page.next_before` until it is `None`. A watch consumes its client.

```rust
let mut watch = client.watch(None, None)?; // use Some(thread_id) for one thread
let update = watch.next().await?;
println!("{}", update.r#type);
watch.cancel().await?;
```

Dropping a watch also closes its dedicated connection.

## Submit once and recover

Use `CreateConversation`, `RenameConversation`, `SendTurn` or `Stop` with a fresh command
UUID. A conversation's provider can be `codex`, `claude`, `copilot` or `antigravity`
when supported. `SendTurn.execution` takes the JSON execution request for that conversation.

```rust
use gups_sdk::{CommandEnvelope, Stop, Uuid};

let envelope = CommandEnvelope::new(Uuid::new_v4(), Stop { thread, observed_run })?;
let scope = client.scope();
// Persist scope and envelope together before sending.
let receipt = client.submit(&envelope).await?;
println!("{}", receipt.outcome.r#type);
```

Check the receipt for rejection. If the result is `Error::Uncertain` or the future
was cancelled, reconnect and use `next.receipt(scope, &envelope).await`. A missing
receipt leaves the outcome open. Never retry automatically.

`client.call` accepts and returns `serde_json::Value` for additional unary calls.
See the [wire schema](https://github.com/Zokiio/gups-code/blob/releases/packages/gups-sdk/src/generated/schema.json) for payloads.
