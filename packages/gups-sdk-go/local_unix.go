//go:build !windows

package gups

import (
	"context"
	"net"
	"path/filepath"
)

func dialLocal(ctx context.Context, home string) (net.Conn, error) {
	return (&net.Dialer{}).DialContext(ctx, "unix", filepath.Join(home, "gupd.sock"))
}
