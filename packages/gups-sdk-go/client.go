// Package gups connects to an existing Gups Code daemon.
package gups

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"slices"
	"sync"
	"sync/atomic"
	"time"
)

var (
	ErrProtocol = errors.New("invalid or incompatible Gups frame")
	ErrStore    = errors.New("different Gups environment or store epoch")
	ErrBusy     = errors.New("connection has an active call or watch")
)

type Options struct {
	Client              string
	Required, Supported []string
}
type Scope struct{ Environment, StoreEpoch string }
type Client struct {
	t         transport
	welcome   Welcome
	busy      atomic.Bool
	closeOnce sync.Once
	id        uint64
}

func (c *Client) Scope() Scope { return Scope{c.welcome.Environment, c.welcome.StoreEpoch} }

func (c *Client) Welcome() Welcome { return c.welcome }

func (c *Client) Close() error {
	var err error
	c.closeOnce.Do(func() { err = c.t.Close() })
	return err
}

func (e *ApiError) Error() string { return e.Code + ": " + e.Message }

// An interrupted read may have consumed part of a frame. Retire the connection.
func (c *Client) exchange(ctx context.Context, send any) (string, json.RawMessage, error) {
	if err := ctx.Err(); err != nil {
		return "", nil, err
	}
	stop := context.AfterFunc(ctx, func() { c.Close() })
	defer stop()
	if send != nil {
		data, err := json.Marshal(send)
		if err != nil {
			return "", nil, err
		}
		if uint64(len(data)) > min(c.welcome.MaxRequestBytes, MaxRequest) {
			return "", nil, errors.New("request exceeds negotiated limit")
		}
		if err = c.t.write(data); err != nil {
			c.Close()
			return "", nil, err
		}
	}
	data, err := c.t.read(min(c.welcome.MaxFrameBytes, MaxFrame))
	if err != nil {
		c.Close()
		if ctx.Err() != nil {
			return "", nil, ctx.Err()
		}
		return "", nil, err
	}
	var f struct {
		Frame string
		Body  json.RawMessage
	}
	if json.Unmarshal(data, &f) != nil || len(f.Body) == 0 {
		c.Close()
		return "", nil, ErrProtocol
	}
	return f.Frame, f.Body, nil
}

func handshake(ctx context.Context, t transport, opts Options) (*Client, error) {
	c := &Client{t: t, welcome: Welcome{MaxRequestBytes: MaxRequest, MaxFrameBytes: MaxFrame}}
	if opts.Client == "" {
		opts.Client = "gups-go/" + SDKVersion
	}
	features := append(slices.Clone(defaultFeatures), opts.Supported...)
	features = append(features, opts.Required...)
	kind, data, err := c.exchange(ctx, map[string]any{"frame": "hello", "body": map[string]any{
		"protocol": Version{Major: ProtocolMajor, Minor: ProtocolMinor}, "client": opts.Client,
		"required_features": append([]string{}, opts.Required...), "supported_features": features}})
	if err != nil {
		c.Close()
		return nil, err
	}
	if kind == "refused" {
		c.Close()
		var b struct{ Error *ApiError }
		if json.Unmarshal(data, &b) == nil && b.Error != nil {
			return nil, b.Error
		}
		return nil, ErrProtocol
	}
	var w Welcome
	if kind != "welcome" || json.Unmarshal(data, &w) != nil || w.Protocol.Major != ProtocolMajor || w.Environment == "" || w.StoreEpoch == "" || w.MaxFrameBytes == 0 || w.MaxRequestBytes == 0 {
		c.Close()
		return nil, ErrProtocol
	}
	for _, name := range opts.Required {
		if !slices.Contains(w.Features, name) {
			c.Close()
			return nil, fmt.Errorf("missing required feature %s", name)
		}
	}
	c.welcome = w
	return c, nil
}

type response struct {
	ID     uint64
	Reply  json.RawMessage
	Error  *ApiError
	Update *Update
	Reason json.RawMessage
}

func (c *Client) receive(ctx context.Context, send any) (string, response, error) {
	kind, data, err := c.exchange(ctx, send)
	var b response
	if err != nil {
		return "", b, err
	}
	if json.Unmarshal(data, &b) != nil || b.ID != c.id {
		c.Close()
		return "", b, ErrProtocol
	}
	if kind == "error" && b.Error != nil && b.Error.Code != "" {
		return "", b, b.Error
	}
	return kind, b, nil
}

func (c *Client) request(call any) any {
	c.id++
	return map[string]any{"frame": "call", "body": map[string]any{"id": c.id, "call": call}}
}

// Call executes a single unary call. Use a separate client for parallel calls.
func (c *Client) Call(ctx context.Context, call any) (json.RawMessage, error) {
	if !c.busy.CompareAndSwap(false, true) {
		return nil, ErrBusy
	}
	defer c.busy.Store(false)
	kind, b, err := c.receive(ctx, c.request(call))
	if err != nil {
		return nil, err
	}
	if kind != "reply" || len(b.Reply) == 0 {
		c.Close()
		return nil, ErrProtocol
	}
	return b.Reply, nil
}

type Page[T any] struct {
	Cursor          Cursor
	Items           []T
	NextBefore      *Position `json:"next_before"`
	Runs, Subagents []json.RawMessage
}

func page[T any](ctx context.Context, c *Client, name, thread string, before *Position, limit int) (Page[T], error) {
	var reply struct {
		Type string
		Page Page[T]
	}
	call := map[string]any{"type": name, "limit": limit, "before": before}
	if name == "history" {
		call["thread"] = thread
	}
	raw, err := c.Call(ctx, call)
	if err != nil {
		return Page[T]{}, err
	}
	if json.Unmarshal(raw, &reply) != nil || reply.Type != name || reply.Page.Items == nil || !c.owns(reply.Page.Cursor) {
		return Page[T]{}, ErrProtocol
	}
	return reply.Page, nil
}

func (c *Client) owns(cur Cursor) bool { return c.Scope() == (Scope{cur.Environment, cur.StoreEpoch}) }

func (c *Client) Projects(ctx context.Context, before *Position, limit int) (Page[Project], error) {
	return page[Project](ctx, c, "projects", "", before, limit)
}

func (c *Client) Threads(ctx context.Context, before *Position, limit int) (Page[Thread], error) {
	return page[Thread](ctx, c, "threads", "", before, limit)
}

func (c *Client) History(ctx context.Context, thread string, before *Position, limit int) (Page[Message], error) {
	return page[Message](ctx, c, "history", thread, before, limit)
}

// Uncertain means the command may have committed. Reconnect and use Receipt.
type Uncertain struct {
	Scope Scope
	ID    string
	Cause error
}

func (e *Uncertain) Error() string { return "unknown outcome for " + e.ID + ": " + e.Cause.Error() }

func (e *Uncertain) Unwrap() error { return e.Cause }

func (c *Client) receipt(ctx context.Context, call any, want, id string) (*Receipt, error) {
	raw, err := c.Call(ctx, call)
	if err != nil {
		return nil, err
	}
	var r struct {
		Type    string
		Receipt *Receipt
	}
	if json.Unmarshal(raw, &r) != nil || r.Type != want {
		return nil, ErrProtocol
	}
	if r.Receipt == nil && want == "receipt" {
		return nil, nil
	}
	if r.Receipt == nil || r.Receipt.Command != id || !c.owns(r.Receipt.Cursor) || r.Receipt.Outcome.Type == "" {
		return nil, ErrProtocol
	}
	return r.Receipt, nil
}

// Submit sends one envelope. Keep the scope and original command for recovery.
func (c *Client) Submit(ctx context.Context, env CommandEnvelope) (*Receipt, error) {
	r, err := c.receipt(ctx, map[string]any{"type": "submit", "command": env}, "submitted", env.ID)
	if err == nil {
		return r, nil
	}
	var api *ApiError
	if errors.As(err, &api) && api.Code != "outcome_unknown" {
		return nil, err
	}
	return nil, &Uncertain{c.Scope(), env.ID, err}
}

// Receipt reads the decision for the original envelope, without resubmitting it.
func (c *Client) Receipt(ctx context.Context, scope Scope, env CommandEnvelope) (*Receipt, error) {
	if scope != c.Scope() {
		return nil, ErrStore
	}
	var cmd struct {
		Type            string
		ExpectedBinding *json.RawMessage `json:"expected_binding"`
		Context         *json.RawMessage
		MessageTurn     *json.RawMessage `json:"message_turn"`
		Plan            struct {
			Action struct {
				Kind    string
				Request *json.RawMessage
			}
		}
	}
	if json.Unmarshal(env.Command, &cmd) != nil || cmd.Type == "" {
		return nil, ErrProtocol
	}
	kind := ""
	switch cmd.Type {
	case "start_queued_turn", "promote_queued_turn", "restart_turn", "acknowledge_restart_cleanup":
		kind = "queue_action_receipt"
	case "fork_thread":
		kind = "history_receipt"
	case "switch_provider":
		kind = "provider_selection_receipt"
	case "set_runtime_policy":
		kind = "policy_receipt"
	case "provider_action":
		a := cmd.Plan.Action
		if a.Request != nil && (a.Kind == "mcp_call" || a.Kind == "set_app_context" || a.Kind == "upload_feedback") {
			return c.receipt(ctx, map[string]any{"type": "provider_interactive_read", "request": map[string]any{"kind": "receipt", "command": env}}, "receipt", env.ID)
		}
		kind = "provider_action_receipt"
	case "send_turn", "send", "send_with_checkpoint", "send_file_context", "send_provider_turn", "send_content_turn", "recover_content_goal", "continue_run", "dismiss_question":
		kind = "tr"
	case "enqueue_turn", "enqueue_file_context":
		if cmd.ExpectedBinding != nil {
			kind = "tr"
		}
	case "steer":
		if cmd.Context != nil {
			kind = "tr"
		}
	case "answer_question":
		if cmd.MessageTurn != nil {
			kind = "tr"
		}
	}
	switch kind {
	case "tr":
		if c.welcome.Protocol.Minor < 1 || !slices.Contains(c.welcome.Features, "turns.receipts.v1") {
			return nil, errors.New("missing turns.receipts.v1")
		}
		return c.receipt(ctx, map[string]any{"type": "tr", "e": []any{env.ID, env.Command}}, "receipt", env.ID)
	case "":
		return c.receipt(ctx, map[string]any{"type": "receipt", "command": env.ID}, "receipt", env.ID)
	default:
		return c.receipt(ctx, map[string]any{"type": kind, "command": env}, "receipt", env.ID)
	}
}

type Watch struct {
	c      *Client
	first  any
	closed atomic.Bool
}
type End struct{ Reason json.RawMessage }

func (e *End) Error() string { return "watch ended: " + string(e.Reason) }

// Watch dedicates this connection to a catalog (empty thread) or thread watch.
// The first Next starts the stream. Close releases the connection.
func (c *Client) Watch(thread string, after *Cursor) (*Watch, error) {
	if after != nil && !c.owns(*after) {
		return nil, ErrStore
	}
	if !c.busy.CompareAndSwap(false, true) {
		return nil, ErrBusy
	}
	var view any = "catalog"
	if thread != "" {
		view = map[string]string{"thread": thread}
	}
	return &Watch{c: c, first: c.request(map[string]any{"type": "watch", "view": view, "after": after})}, nil
}

func (w *Watch) Next(ctx context.Context) (*Update, error) {
	if w.closed.Load() {
		return nil, net.ErrClosed
	}
	kind, b, err := w.c.receive(ctx, w.first)
	w.first = nil
	if err == nil {
		switch {
		case kind == "end":
			err = &End{b.Reason}
		case kind != "item" || b.Update == nil:
			err = ErrProtocol
		default:
			u := b.Update
			var cur *Cursor
			switch u.Type {
			case "reset", "catalog_page":
				if u.Snapshot != nil {
					cur = &u.Snapshot.Cursor
				}
			case "changes":
				if u.Changes != nil {
					cur = u.Through
				}
			case "catalog_pages_end":
				cur = u.Cursor
			}
			if cur == nil {
				err = ErrProtocol
			} else if !w.c.owns(*cur) {
				err = ErrStore
			}
		}
	}
	if err != nil {
		w.closed.Store(true)
		w.c.Close()
		return nil, err
	}
	return b.Update, nil
}

// Close sends Cancel then closes the dedicated client. Call after Next returns.
func (w *Watch) Close() error {
	if w.closed.Swap(true) {
		return nil
	}
	defer w.c.Close()
	if w.first != nil {
		return nil
	}
	data, _ := json.Marshal(map[string]any{"frame": "cancel", "body": map[string]uint64{"id": w.c.id}})
	timer := time.AfterFunc(time.Second, func() { w.c.Close() })
	defer timer.Stop()
	return w.c.t.write(data)
}
