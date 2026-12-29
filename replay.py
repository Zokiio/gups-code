"""Exercise both SDKs using a directory containing thread-shell-2.jsonl and session.jsonl.

From the repository root, after building both test binaries, run:
    python3 -B replay.py "$RECORDINGS" go test -C packages/gups-sdk-go -count=1 -run TestReplay
    python3 -B replay.py "$RECORDINGS" cargo test --manifest-path packages/gups-sdk-rust/Cargo.toml --test client -- --ignored --exact replay
"""
import json
import os
from pathlib import Path
import socket
import struct
import subprocess
import sys
import tempfile


def recording(directory, name, conn):
    rows = (json.loads(line) for line in (directory / (name + ".jsonl")).read_text().splitlines())
    return [x["frame"] for x in rows if x.get("conn") == conn and "frame" in x]


def select(frames, kind, **props):
    return next(f for f in frames if f["frame"] == kind and
                all(f["body"].get(k) == v for k, v in props.items()))


def read(stream):
    size, = struct.unpack(">I", stream.read(4))
    return json.loads(stream.read(size))


def write(stream, frame, call_id=None):
    if call_id is not None:
        frame = dict(frame, body=dict(frame["body"], id=call_id))
    data = json.dumps(frame).encode()
    stream.write(struct.pack(">I", len(data)) + data)
    stream.flush()


def serve(listener, frames, expected, *answers, cancel=False):
    conn, _ = listener.accept()
    with conn, conn.makefile("rwb") as stream:
        conn.settimeout(15)
        hello = read(stream)
        assert hello["frame"] == "hello" and hello["body"]["protocol"]["major"] == 6
        write(stream, select(frames, "welcome"))
        request = read(stream)
        assert request["frame"] == "call" and request["body"]["call"] == expected, request
        for answer in answers:
            write(stream, answer, request["body"]["id"])
        if cancel:
            end = read(stream)
            assert end["frame"] == "cancel" and end["body"]["id"] == request["body"]["id"]


def run(directory, binary):
    first = recording(directory, "thread-shell-2", "window")
    second = recording(directory, "thread-shell-2", "window-2")
    session = recording(directory, "session", "driver")
    lookup = next(f["body"]["call"] for f in second if f["frame"] == "call" and f["body"]["call"]["type"] == "receipt")
    submit = next(f["body"]["call"] for f in first if f["frame"] == "call" and
                  f["body"]["call"]["type"] == "submit" and f["body"]["call"]["command"]["id"] == lookup["command"])
    receipt = next(f for f in second if f["frame"] == "reply" and f["body"]["reply"]["type"] == "receipt")
    history = next(f for f in session if f["frame"] == "reply" and f["body"]["reply"]["type"] == "history")
    turn = next(f for f in session if f["frame"] == "call" and f["body"]["call"]["type"] == "tr")
    turn_id, command = turn["body"]["call"]["e"]
    page = select(session, "call", id=history["body"]["id"])["body"]["call"]
    watch = next(f for f in first if f["frame"] == "call" and f["body"]["call"]["type"] == "watch")
    updates = [f for f in first if f["frame"] == "item" and f["body"]["id"] == watch["body"]["id"]]
    with tempfile.TemporaryDirectory() as home, socket.socket(socket.AF_UNIX) as listener:
        listener.bind(home + "/gupd.sock")
        listener.listen()
        listener.settimeout(15)
        env = dict(os.environ, GUPS_REPLAY=home, GUPS_COMMAND=json.dumps(submit["command"]), GUPS_THREAD=page["thread"],
                   GUPS_TURN=json.dumps({"id": turn_id, "command": command}))
        with subprocess.Popen(binary, env=env) as process:
            try:
                serve(listener, first, submit)  # Lose the reply after reading the command.
                serve(listener, second, lookup, receipt)
                serve(listener, first, watch["body"]["call"], *updates[:2], cancel=True)
                serve(listener, session, page, history)
                serve(listener, session, turn["body"]["call"], select(session, "reply", id=turn["body"]["id"]))
                if process.wait(timeout=15):
                    raise RuntimeError("SDK replay failed")
            finally:
                if process.poll() is None:
                    process.terminate()


if __name__ == "__main__":
    run(Path(sys.argv[1]), sys.argv[2:])
