# pi-oh-my

A trusted-friends pi agent setup. This repo stores a shareable `~/.pi/agent` configuration, inspired by <https://git.msfjarvis.dev/msfjarvis/my-pi>.

## What this includes

- Agents in `pi/agents/`
- Prompt templates in `pi/prompts/`
- Skills in `pi/skills/`
- Theme files in `pi/themes/`
- Bash permission preferences in `pi/settings.json`
- Public pi packages:
  - `git:github.com/obra/superpowers`
  - `npm:pi-lens`
  - `npm:@tintinweb/pi-subagents`
  - `npm:pi-web-access`
  - `npm:@juicesharp/rpiv-todo`
  - `npm:pi-mcporter`

## What this does not include

- `auth.json`
- Session history
- API keys or provider credentials
- A default provider or model
- Private local packages such as `../../Code/pi-chat-bridge`

## Requirements

- Node.js and npm
- git
- pi installed from <https://pi.dev>

## Install

Clone the repo:

```bash
git clone git@github.com:cmptr/pi-oh-my.git
cd pi-oh-my
```

Install the setup into `~/.pi/agent`:

```bash
./scripts/install.sh
```

The installer symlinks files from `pi/` into `~/.pi/agent`. If files already exist, it moves them into a timestamped backup directory under `~/.pi/agent/backups/`.

Start pi:

```bash
pi
```

Then authenticate with `/login` or configure API keys, and choose your preferred model in pi.

## Update

From the repo:

```bash
./scripts/update.sh
```

This runs `git pull --ff-only`, refreshes local npm dependencies if needed, and runs `pi update`. `pi update` updates pi packages, including `git:github.com/obra/superpowers`.

## Manual update

If you do not want to use the helper script:

```bash
git pull --ff-only
pi update
```

## Notes for maintainers

Keep personal runtime files out of git. Before pushing, check:

```bash
git status --short
rg 'defaultProvider|defaultModel|enabledModels|\.\./\.\./Code/pi-chat-bridge|auth.json' .
```

Provider and model defaults are intentionally omitted so each user can choose their own setup.
