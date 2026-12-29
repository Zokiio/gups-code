package gups

import (
	"context"
	"encoding/json"
	"io"
	"net"
	"os"
	"path/filepath"
	"regexp"

	"github.com/Microsoft/go-winio"
)

func dialLocal(ctx context.Context, home string) (net.Conn, error) {
	f, err := os.Open(filepath.Join(home, "gupd.endpoint"))
	if err != nil {
		return nil, err
	}
	defer f.Close()
	b, err := io.ReadAll(io.LimitReader(f, 4097))
	if err != nil {
		return nil, err
	}
	var endpoint struct{ Pipe string }
	if len(b) > 4096 || json.Unmarshal(b, &endpoint) != nil || !regexp.MustCompile(`^\\\\\.\\pipe\\gups-S-1-\d+(?:-\d+)+-[0-9a-f]{32}$`).MatchString(endpoint.Pipe) {
		return nil, ErrProtocol
	}
	return winio.DialPipeContext(ctx, endpoint.Pipe)
}
