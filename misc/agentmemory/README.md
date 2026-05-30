# agentmemory service assets

This directory contains Linux/NixOS-friendly assets for running the local agentmemory server used by the pi extension.

## Manual run

```bash
npx -y @agentmemory/agentmemory
```

The pi extension expects the server at:

```text
http://localhost:3111
```

## Scripted run

```bash
./misc/agentmemory/run-agentmemory.sh
```

Logs go to:

```text
~/.local/state/agentmemory/agentmemory.log
```

## User systemd service

Install the runner and service manually:

```bash
mkdir -p ~/.local/bin ~/.config/systemd/user
mkdir -p ~/.agentmemory
cp misc/agentmemory/run-agentmemory.sh ~/.local/bin/run-agentmemory.sh
cp misc/agentmemory/iii-config.yaml ~/.agentmemory/iii-config.yaml
cp misc/agentmemory/agentmemory.service ~/.config/systemd/user/agentmemory.service
systemctl --user daemon-reload
systemctl --user enable --now agentmemory.service
```

Check status:

```bash
systemctl --user status agentmemory.service
journalctl --user -u agentmemory.service -f
```

## Network binding

The bundled `iii-config.yaml` binds the REST API and stream worker to `0.0.0.0` so other machines on the network can reach port 3111/3112. Keep `AGENTMEMORY_URL` pointed at `http://localhost:3111` for local pi clients unless they need to use a LAN hostname.

## NixOS/Home Manager

Prefer managing the service in `/home/atb/nixos-config` for Aaron's machines. This repo keeps the portable service assets only.
```
