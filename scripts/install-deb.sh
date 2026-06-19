#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
deb_dir="$repo_root/src-tauri/target/release/bundle/deb"

if [[ ! -d "$deb_dir" ]]; then
  echo "No Debian bundle directory found. Run: npm run tauri:build" >&2
  exit 1
fi

mapfile -t packages < <(find "$deb_dir" -maxdepth 1 -type f -name "*.deb" | sort)

if [[ "${#packages[@]}" -eq 0 ]]; then
  echo "No .deb package found in $deb_dir. Run: npm run tauri:build" >&2
  exit 1
fi

if [[ "${#packages[@]}" -gt 1 ]]; then
  echo "Multiple .deb packages found; installing the newest one." >&2
  mapfile -t packages < <(ls -1t "$deb_dir"/*.deb)
fi

sudo apt install "${packages[0]}"
