#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="${repo_dir}/agent"
target_dir="${PI_CODING_AGENT_DIR:-${HOME}/.pi/agent}"
backup_dir="${target_dir}/backups/$(date +%Y%m%d-%H%M%S)"

items=(
  agents
  prompts
  skills
  themes
  extensions
  settings.json
  sandbox.json
  mcporter.json
  keybindings.json
  package.json
  package-lock.json
)

if [[ ! -d "${source_dir}" ]]; then
  echo "Missing ${source_dir}" >&2
  exit 1
fi

mkdir -p "${target_dir}"

backup_existing() {
  local target="${1:?}"
  local name="${2:?}"

  if [[ ! -e "${target}" && ! -L "${target}" ]]; then
    return
  fi

  if [[ -L "${target}" && "$(readlink "${target}")" == "${source_dir}/${name}" ]]; then
    rm "${target}"
    return
  fi

  mkdir -p "${backup_dir}"
  mv "${target}" "${backup_dir}/${name}"
}

for item in "${items[@]}"; do
  source="${source_dir}/${item}"
  target="${target_dir}/${item}"

  if [[ ! -e "${source}" && ! -L "${source}" ]]; then
    echo "Skipping missing ${source}"
    continue
  fi

  backup_existing "${target}" "${item}"
  ln -s "${source}" "${target}"
done

if [[ -f "${source_dir}/package.json" ]]; then
  npm --prefix "${source_dir}" install
fi

if [[ -d "${backup_dir}" ]]; then
  echo "Backed up existing files to ${backup_dir}"
fi

echo "Installed pi agent config into ${target_dir}"
echo "Brain memory extension is expected at ${target_dir}/extensions/pi-obsidian-brain"
echo "Configure it with ~/Code/pi-obsidian-brain/config.json, then run /brain status inside pi."
