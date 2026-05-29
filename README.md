# pi-oh-my

A trusted-friends pi agent setup. This repo is meant to live directly at `~/.pi/agent`.

## What this includes

- Agents in `agents/`
- Prompt templates in `prompts/`
- Skills in `skills/`
- Theme files in `themes/`
- Bash permission preferences in `settings.json`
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

If you already have a `~/.pi/agent`, back it up first:

```bash
mv ~/.pi/agent ~/.pi/agent.backup.$(date +%Y%m%d-%H%M%S)
```

Clone this repo directly into pi's agent directory:

```bash
git clone git@github.com:cmptr/pi-oh-my.git ~/.pi/agent
cd ~/.pi/agent
```

Install local npm dependencies used by helper tooling:

```bash
npm install
```

Start pi:

```bash
pi
```

Then authenticate with `/login` or configure API keys, and choose your preferred model in pi.

## Update

From `~/.pi/agent`:

```bash
./scripts/update.sh
```

This runs `git pull --ff-only`, refreshes local npm dependencies, and runs `pi update`. `pi update` updates pi packages, including `git:github.com/obra/superpowers`.

## Manual update

If you do not want to use the helper script:

```bash
git pull --ff-only
npm install
pi update
```

## Notes for maintainers

Keep personal runtime files out of git. Before pushing, check:

```bash
git status --short
rg 'defaultProvider|defaultModel|enabledModels|\.\./\.\./Code/pi-chat-bridge|auth.json' .
```

Provider and model defaults are intentionally omitted so each user can choose their own setup.
