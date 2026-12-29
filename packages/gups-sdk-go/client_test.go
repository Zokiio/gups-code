package gups

import (
	"context"
	"encoding/json"
	"errors"
	"net"
	"os"
	"testing"
)

func TestReplay(t *testing.T) {
	home := os.Getenv("GUPS_REPLAY")
	if home == "" {
		t.Skip("run through replay.py with the daemon recordings")
	}
	ctx := context.Background()
	open := func() *Client {
		c, err := Local(ctx, home, Options{})
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { c.Close() })
		return c
	}
	var env CommandEnvelope
	if err := json.Unmarshal([]byte(os.Getenv("GUPS_COMMAND")), &env); err != nil {
		t.Fatal(err)
	}
	first := open()
	_, err := first.Submit(ctx, env)
	var lost *Uncertain
	if !errors.As(err, &lost) || lost.ID != env.ID {
		t.Fatalf("expected unknown outcome: %v", err)
	}
	next := open()
	if _, err := next.Receipt(ctx, Scope{}, env); !errors.Is(err, ErrStore) {
		t.Fatal("foreign receipt lookup")
	}
	receipt, err := next.Receipt(ctx, lost.Scope, env)
	if err != nil || receipt == nil || receipt.Outcome.Type != "accepted" {
		t.Fatalf("receipt: %v %v", receipt, err)
	}
	w, err := open().Watch("", nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, kind := range []string{"reset", "changes"} {
		u, err := w.Next(ctx)
		if err != nil || u.Type != kind {
			t.Fatalf("%v %v", u, err)
		}
	}
	if err := w.Close(); err != nil {
		t.Fatal(err)
	}
	page, err := open().History(ctx, os.Getenv("GUPS_THREAD"), nil, 256)
	if err != nil || len(page.Items) != 2 {
		t.Fatalf("history: %v", err)
	}
	var turn CommandEnvelope
	if err := json.Unmarshal([]byte(os.Getenv("GUPS_TURN")), &turn); err != nil {
		t.Fatal(err)
	}
	var body SendTurn
	if err := json.Unmarshal(turn.Command, &body); err != nil {
		t.Fatal(err)
	}
	turn, err = body.Envelope(turn.ID)
	if err != nil {
		t.Fatal(err)
	}
	c := open()
	result, err := c.Receipt(ctx, c.Scope(), turn)
	if err != nil || result == nil || result.Command != turn.ID {
		t.Fatalf("turn: %v", err)
	}
}

func TestBoundBeforePayload(t *testing.T) {
	for _, n := range []byte{0, 8} {
		a, b := net.Pipe()
		go func() { defer b.Close(); b.Write([]byte{0, 0, 0, n}) }()
		_, err := (stream{a}).read(7)
		a.Close()
		if !errors.Is(err, ErrProtocol) {
			t.Fatal(err)
		}
	}
}
func TestRejectInsecureRemote(t *testing.T) {
	if _, err := Remote(context.Background(), "ws://example.invalid/ws", "example", Options{}); err == nil {
		t.Fatal("plaintext token")
	}
}
