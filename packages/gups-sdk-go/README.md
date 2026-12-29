# Gups Code SDK for Go

From a Go 1.23+ module, install the current nightly SDK. Commit the resolved version in `go.mod`.

```sh
go get github.com/Zokiio/gups-code/packages/gups-sdk-go@releases
```

Import it as `gups "github.com/Zokiio/gups-code/packages/gups-sdk-go"`.
The [catalog example](examples/catalog/main.go) prints project IDs and names. With an
existing test daemon, run it from this directory.

```sh
GUPS_HOME=/path/to/test-home go run ./examples/catalog
```

## Connect and read

- `gups.Local(ctx, home, opts)` opens a Unix socket or Windows named pipe. Use a trusted, owner-only daemon home.
- `gups.Remote(ctx, "wss://host/ws", token, opts)` uses a paired web session. Supply the session token separately from the URL. Keep it out of logs.
- `gups.Connect(ctx, conn, opts)` accepts an already authenticated `net.Conn` carrying length-prefixed frames.

Use `Options.Required` to require named features and `Options.Supported` for optional ones.
Inspect `client.Welcome()` for the negotiated protocol, server features and limits.
Always close the client. A connection accepts one active call. Give concurrent operations
separate clients. Cancelling an in-flight call closes its connection.

`Projects`, `Threads` and `History` take a page size. Pass `nil` for the first position and
use `page.NextBefore` until it is nil. A watch takes ownership of a dedicated connection.

```go
watch, err := client.Watch("", nil) // empty thread selects the catalog
if err != nil { return err }
defer watch.Close()
for {
    update, err := watch.Next(ctx)
    if err != nil { return err }
    fmt.Println(update.Type)
}
```

Call `Next` serially. Cancel its context to interrupt a blocked read. Between reads,
`Close` sends the cancellation frame and closes the connection.

## Submit once and recover

`CreateConversation`, `RenameConversation`, `SendTurn` and `Stop` have an `Envelope(commandID)`
method. Use a fresh UUID for each new command. A conversation's provider can be `codex`,
`claude`, `copilot` or `antigravity` when the daemon supports it.
`SendTurn.Execution` takes the JSON execution request for that conversation.

```go
env, err := (gups.Stop{Thread: threadID, ObservedRun: runID}).Envelope(commandID)
if err != nil { return err }
scope := client.Scope()
// Persist scope and env together before sending.
receipt, err := client.Submit(ctx, env)
if err != nil { return err }
fmt.Println(receipt.Outcome.Type)
```

A receipt can record rejection. A `*gups.Uncertain` error means the daemon may have
admitted the command. After reconnecting, use `next.Receipt(ctx, scope, env)` with the
original envelope. A missing receipt leaves the outcome open. Never retry automatically.

`Call` accepts a JSON-encodable unary call and returns `json.RawMessage`. See the
[wire schema](https://github.com/Zokiio/gups-code/blob/releases/packages/gups-sdk/src/generated/schema.json) for additional payloads.
