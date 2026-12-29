use crate::{Error, MAX_FRAME, WS_PROTOCOL};
use futures_util::{SinkExt, StreamExt};
use std::path::Path;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};
use tokio_tungstenite::{
    MaybeTlsStream, WebSocketStream, connect_async_with_config,
    tungstenite::{Message, client::IntoClientRequest, protocol::WebSocketConfig},
};

pub(crate) trait Duplex: AsyncRead + AsyncWrite + Unpin + Send {}
impl<T: AsyncRead + AsyncWrite + Unpin + Send> Duplex for T {}

pub(crate) enum Transport {
    Stream(Box<dyn Duplex>),
    Web(Box<WebSocketStream<MaybeTlsStream<tokio::net::TcpStream>>>),
}

impl Transport {
    pub(crate) async fn local(home: &Path) -> Result<Self, Error> {
        if home.as_os_str().is_empty() {
            return Err(Error::Protocol);
        }
        #[cfg(unix)]
        let socket = tokio::net::UnixStream::connect(home.join("gupd.sock")).await?;
        #[cfg(windows)]
        let socket = {
            use tokio::net::windows::named_pipe::ClientOptions;
            let file = tokio::fs::File::open(home.join("gupd.endpoint")).await?;
            let mut data = Vec::new();
            file.take(4097).read_to_end(&mut data).await?;
            let path = pipe_name(&data)?;
            ClientOptions::new().open(path)?
        };
        Ok(Self::Stream(Box::new(socket)))
    }

    pub(crate) async fn remote(endpoint: &str, token: &str) -> Result<Self, Error> {
        let mut req = endpoint
            .into_client_request()
            .map_err(|_| Error::Protocol)?;
        let uri = req.uri();
        if uri.scheme_str() != Some("wss")
            || uri.path() != "/ws"
            || uri.query().is_some()
            || uri.authority().is_none_or(|a| a.as_str().contains('@'))
            || endpoint.contains('#')
            || token.is_empty()
            || !token
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'-' | b'_'))
        {
            return Err(Error::Protocol);
        }
        let headers = req.headers_mut();
        headers.insert(
            "Sec-WebSocket-Protocol",
            WS_PROTOCOL.parse().map_err(|_| Error::Protocol)?,
        );
        let mut bearer =
            tokio_tungstenite::tungstenite::http::HeaderValue::from_str(&format!("Bearer {token}"))
                .map_err(|_| Error::Protocol)?;
        bearer.set_sensitive(true);
        headers.insert("Authorization", bearer);
        let config = WebSocketConfig::default()
            .max_message_size(Some(MAX_FRAME))
            .max_frame_size(Some(MAX_FRAME));
        let (ws, res) = connect_async_with_config(req, Some(config), false)
            .await
            .map_err(|_| Error::WebSocket)?;
        if res
            .headers()
            .get("Sec-WebSocket-Protocol")
            .and_then(|v| v.to_str().ok())
            != Some(WS_PROTOCOL)
        {
            return Err(Error::Protocol);
        }
        Ok(Self::Web(Box::new(ws)))
    }

    pub(crate) async fn send(&mut self, data: Vec<u8>) -> Result<(), Error> {
        match self {
            Self::Stream(io) => {
                io.write_u32(data.len() as u32).await?;
                io.write_all(&data).await?;
                io.flush().await?;
            }
            Self::Web(ws) => ws
                .send(Message::text(
                    String::from_utf8(data).map_err(|_| Error::Protocol)?,
                ))
                .await
                .map_err(|_| Error::WebSocket)?,
        }
        Ok(())
    }

    pub(crate) async fn read(&mut self, limit: usize) -> Result<Vec<u8>, Error> {
        match self {
            Self::Stream(io) => {
                let size = io.read_u32().await? as usize;
                if size == 0 || size > limit {
                    return Err(Error::Protocol);
                }
                let mut data = vec![0; size];
                io.read_exact(&mut data).await?;
                Ok(data)
            }
            Self::Web(ws) => loop {
                match ws.next().await {
                    Some(Ok(Message::Text(text))) if text.len() <= limit => {
                        return Ok(text.as_bytes().to_vec());
                    }
                    Some(Ok(Message::Ping(_) | Message::Pong(_))) => continue,
                    _ => return Err(Error::WebSocket),
                }
            },
        }
    }
}

#[cfg(any(test, windows))]
fn pipe_name(data: &[u8]) -> Result<String, Error> {
    #[derive(serde::Deserialize)]
    struct Endpoint {
        pipe: String,
    }
    if data.len() > 4096 {
        return Err(Error::Protocol);
    }
    let Endpoint { pipe } = serde_json::from_slice(data)?;
    let (sid, nonce) = pipe
        .strip_prefix(r"\\.\pipe\gups-S-1-")
        .and_then(|s| s.rsplit_once('-'))
        .ok_or(Error::Protocol)?;
    if !sid.contains('-')
        || !sid
            .split('-')
            .all(|part| !part.is_empty() && part.bytes().all(|b| b.is_ascii_digit()))
        || nonce.len() != 32
        || !nonce
            .bytes()
            .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
    {
        return Err(Error::Protocol);
    }
    Ok(pipe)
}

#[test]
fn only_local_daemon_pipes() {
    for host in [".", "server"] {
        let record =
            serde_json::json!({"pipe":format!(r"\\{host}\pipe\gups-S-1-5-21-{}", "a".repeat(32))});
        assert_eq!(
            pipe_name(record.to_string().as_bytes()).is_ok(),
            host == "."
        );
    }
}
