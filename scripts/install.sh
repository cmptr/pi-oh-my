#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target_dir="${PI_CODING_AGENT_DIR:-${HOME}/.pi/agent}"

if [[ "$(cd "${target_dir}" 2>/dev/null && pwd)" != "${repo_dir}" ]]; then
	echo "This repo is intended to live directly at ${target_dir}." >&2
	echo "Current repo: ${repo_dir}" >&2
	echo "Clone it with: git clone git@github.com:cmptr/pi-oh-my.git ${target_dir}" >&2
	exit 1
fi

npm --prefix "${repo_dir}" install

echo "pi-oh-my is installed at ${target_dir}"
echo "Next: run pi, authenticate with /login or API keys, choose a model, then run pi update."
