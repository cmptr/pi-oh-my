#!/usr/bin/env bash
set -euo pipefail

log_dir="${XDG_STATE_HOME:-${HOME}/.local/state}/agentmemory"
log_file="${log_dir}/agentmemory.log"

mkdir -p "${log_dir}"

{
	echo "=== agentmemory started at $(date --iso-8601=seconds) ==="
	echo "PATH=${PATH}"
	echo "node=$(command -v node || true)"
	echo "npm=$(command -v npm || true)"
	echo "npx=$(command -v npx || true)"
} >>"${log_file}"

export CI=true
export GRAPH_EXTRACTION_ENABLED=true
export AGENTMEMORY_III_CONFIG="${AGENTMEMORY_III_CONFIG:-${HOME}/.agentmemory/iii-config.yaml}"
exec npx -y @agentmemory/agentmemory >>"${log_file}" 2>&1
