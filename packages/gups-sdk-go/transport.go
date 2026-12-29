package gups

import (
	"context"
	"encoding/binary"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"unicode/utf8"

	"github.com/gorilla/websocket"
)

type transport interface {
	read(uint64) ([]byte, error)
	write([]byte) error
	Close() error
}

type stream struct{ net.Conn }

func (s stream) write(data []byte) error {
	var header [4]byte
	binary.BigEndian.PutUint32(header[:], uint32(len(data)))
	if _, err := s.Write(header[:]); err != nil {
		return err
	}
	_, err := s.Write(data)
	return err
}

func (s stream) read(limit uint64) ([]byte, error) {
	var header [4]byte
	if _, err := io.ReadFull(s, header[:]); err != nil {
		return nil, err
	}
	n := binary.BigEndian.Uint32(header[:])
	if n == 0 || uint64(n) > limit {
		return nil, ErrProtocol
	}
	data := make([]byte, n)
	_, err := io.ReadFull(s, data)
	if err == nil && !utf8.Valid(data) {
		return nil, ErrProtocol
	}
	return data, err
}

type socket struct{ *websocket.Conn }

func (s socket) write(data []byte) error { return s.WriteMessage(websocket.TextMessage, data) }

func (s socket) read(limit uint64) ([]byte, error) {
	s.SetReadLimit(int64(limit))
	kind, data, err := s.ReadMessage()
	if err == nil && (kind != websocket.TextMessage || !utf8.Valid(data)) {
		return nil, ErrProtocol
	}
	return data, err
}

// Connect takes ownership of an already authenticated length-prefixed connection.
func Connect(ctx context.Context, conn net.Conn, opts Options) (*Client, error) {
	return handshake(ctx, stream{conn}, opts)
}

// Local opens the socket or named pipe of an existing trusted daemon home.
func Local(ctx context.Context, home string, opts Options) (*Client, error) {
	if home == "" {
		return nil, errors.New("missing daemon home")
	}
	conn, err := dialLocal(ctx, home)
	if err != nil {
		return nil, err
	}
	return Connect(ctx, conn, opts)
}

// Remote connects to the paired web endpoint. The token stays out of the URL.
func Remote(ctx context.Context, endpoint, token string, opts Options) (*Client, error) {
	u, err := url.Parse(endpoint)
	if err != nil || u.Scheme != "wss" || u.Hostname() == "" || u.User != nil || u.Path != "/ws" || u.RawQuery != "" || u.Fragment != "" || !regexp.MustCompile("^[A-Za-z0-9_-]+$").MatchString(token) {
		return nil, errors.New("expected wss://host/ws and a paired session token")
	}
	d := websocket.Dialer{Subprotocols: []string{WSProtocol}}
	conn, _, err := d.DialContext(ctx, endpoint, http.Header{"Authorization": {"Bearer " + token}})
	if err != nil {
		return nil, err
	}
	if conn.Subprotocol() != WSProtocol {
		conn.Close()
		return nil, ErrProtocol
	}
	return handshake(ctx, socket{conn}, opts)
}
