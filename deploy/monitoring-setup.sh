#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "$0")" && pwd)"
monitor_dir="/srv/task-management-monitoring"
domain="monitor.examen.wildcode.fr"
nginx_site="/etc/nginx/sites-available/$domain"

[ "$(id -u)" -eq 0 ] || { echo "Run as root" >&2; exit 1; }

install -d -o root -g root -m 0755 "$monitor_dir"
install -o root -g root -m 0644 \
  "$script_dir/monitoring-compose.yaml" "$monitor_dir/compose.yaml"

docker compose --project-name task-management-monitoring \
  --file "$monitor_dir/compose.yaml" pull
docker compose --project-name task-management-monitoring \
  --file "$monitor_dir/compose.yaml" up -d

cat > "$nginx_site" <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name monitor.examen.wildcode.fr;

    location / {
        proxy_pass http://127.0.0.1:3300;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

ln -sfn "$nginx_site" "/etc/nginx/sites-enabled/$domain"
nginx -t
systemctl reload nginx

echo "Uptime Kuma available on http://$domain"
echo "After DNS propagation, enable HTTPS with: certbot --nginx -d $domain"
