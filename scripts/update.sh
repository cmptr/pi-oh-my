#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "${repo_dir}"

git pull --ff-only
npm install
pi update

echo "Updated repo and pi packages. pi update also updates git:github.com/obra/superpowers."
