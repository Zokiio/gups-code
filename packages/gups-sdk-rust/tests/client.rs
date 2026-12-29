use gups_sdk::{Client, CommandEnvelope, Error, Options, Scope, SendTurn, Uuid};
use std::env;
use tokio::io::{AsyncReadExt, AsyncWriteExt};

#[tokio::test]
#[ignore = "run through replay.py with the daemon recordings"]
async fn replay() {
    let home = env::var("GUPS_REPLAY").unwrap();
    let open = || Client::local(&home, Options::default());
    let command: CommandEnvelope =
        serde_json::from_str(&env::var("GUPS_COMMAND").unwrap()).unwrap();
    let mut first = open().await.unwrap();
    let Error::Uncertain { scope, id, .. } = first.submit(&command).await.unwrap_err() else {
        panic!("expected lost reply")
    };
    assert_eq!(id, command.id);
    let mut next = open().await.unwrap();
    let other = Scope {
        store_epoch: Uuid::new_v4(),
        ..scope
    };
    assert!(matches!(
        next.receipt(other, &command).await,
        Err(Error::StoreChanged)
    ));
    let receipt = next.receipt(scope, &command).await.unwrap().unwrap();
    assert_eq!(receipt.outcome.r#type, "accepted");
    let mut watch = open().await.unwrap().watch(None, None).unwrap();
    for kind in ["reset", "changes"] {
        assert_eq!(watch.next().await.unwrap().r#type, kind);
    }
    watch.cancel().await.unwrap();
    let thread = env::var("GUPS_THREAD").unwrap().parse().unwrap();
    let page = open()
        .await
        .unwrap()
        .history(thread, None, 256)
        .await
        .unwrap();
    assert_eq!(page.items.len(), 2);
    let turn: CommandEnvelope = serde_json::from_str(&env::var("GUPS_TURN").unwrap()).unwrap();
    let body: SendTurn = serde_json::from_value(turn.command).unwrap();
    let turn = CommandEnvelope::new(turn.id, body).unwrap();
    let mut c = open().await.unwrap();
    let result = c.receipt(c.scope(), &turn).await.unwrap().unwrap();
    assert_eq!(result.command, turn.id);
}

#[tokio::test]
async fn oversized_welcome_is_rejected_before_body() {
    let (a, mut b) = tokio::io::duplex(8192);
    let peer = async move {
        let size = b.read_u32().await.unwrap();
        b.read_exact(&mut vec![0; size as usize]).await.unwrap();
        b.write_u32(u32::MAX).await.unwrap();
    };
    let (result, ()) = tokio::join!(Client::connect(a, Options::default()), peer);
    assert!(matches!(result, Err(Error::Protocol)));
}

#[tokio::test]
async fn no_plaintext_session_token() {
    assert!(matches!(
        Client::remote("ws://example.invalid/ws", "example", Options::default()).await,
        Err(Error::Protocol)
    ));
}
