# agentmemory pi extension

This vendored extension integrates [agentmemory](https://github.com/rohitg00/agentmemory) with pi.

In this repo, the extension lives at:

```text
agent/extensions/agentmemory/
```

`../../scripts/install.sh` links `agent/extensions` into `~/.pi/agent/extensions`, where pi auto-discovers it.

## What it adds

- `memory_health` — confirm the shared memory server is reachable
- `memory_search` — search prior decisions, bugs, workflows, and preferences
- `memory_save` — write durable facts back to long-term memory
- `/agentmemory-status` — check health from inside pi
- `before_agent_start` recall — injects relevant memories into the prompt
- `agent_end` capture — saves completed conversation turns back to agentmemory

## Server

The extension expects an agentmemory server at:

```text
http://localhost:3111
```

Start one manually:

```bash
npx -y @agentmemory/agentmemory
```

Or use the helper assets in:

```text
misc/agentmemory/
```

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `AGENTMEMORY_URL` | `http://localhost:3111` | agentmemory server URL |
| `AGENTMEMORY_SECRET` | none | Bearer token for protected instances |
| `AGENTMEMORY_REQUIRE_HTTPS` | off | When set to `1`, refuses to send a bearer token over plaintext HTTP to a non-loopback host. |

## Smoke test

Run pi and use:

```text
/agentmemory-status
```

A healthy setup reports `agentmemory healthy` and shows a footer status like `🧠 agentmemory`.
