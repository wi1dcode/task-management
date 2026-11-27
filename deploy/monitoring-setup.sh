#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "$0")" && pwd)"
monitor_dir="/srv/task-management-monitoring"

[ "$(id -u)" -eq 0 ] || { echo "Run as root" >&2; exit 1; }

install -d -o root -g root -m 0755 "$monitor_dir"
install -o root -g root -m 0644 \
  "$script_dir/monitoring-compose.yaml" "$monitor_dir/compose.yaml"

docker compose --project-name task-management-monitoring \
  --file "$monitor_dir/compose.yaml" pull
docker compose --project-name task-management-monitoring \
  --file "$monitor_dir/compose.yaml" up -d

echo "Uptime Kuma available on http://127.0.0.1:3300"
