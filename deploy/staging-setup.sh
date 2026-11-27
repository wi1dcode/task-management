#!/usr/bin/env bash
set -euo pipefail

domain="staging.examen.wildcode.fr"
base_dir="/srv/task-management-staging"
script_dir="$(cd "$(dirname "$0")" && pwd)"
deploy_account="${DEPLOY_ACCOUNT:?Set DEPLOY_ACCOUNT}"

[ "$(id -u)" -eq 0 ] || { echo "Run as root" >&2; exit 1; }
[[ "$deploy_account" =~ ^[a-z_][a-z0-9_-]*$ ]] || { echo "Invalid deploy account" >&2; exit 2; }

id "$deploy_account" >/dev/null 2>&1 || { echo "Deploy account not found" >&2; exit 3; }

install -d -o root -g root -m 0755 "$base_dir" "$base_dir/releases"
install -d -o "$deploy_account" -g "$deploy_account" -m 0750 "$base_dir/incoming"
install -d -o root -g root -m 0750 "$base_dir/shared"

if [ ! -f "$base_dir/shared/.env" ]; then
  umask 077
  cat > "$base_dir/shared/.env" <<EOF
APP_HOST=127.0.0.1
APP_PORT=3200
CLIENT_ORIGINS=https://$domain
COOKIE_SECURE=true
LOG_LEVEL=info
MONGO_DATABASE=task_management_staging
MONGO_ROOT_USERNAME=staging_root
MONGO_ROOT_PASSWORD=$(openssl rand -hex 32)
MONGO_APP_USERNAME=staging_app
MONGO_APP_PASSWORD=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -base64 48)
EOF
fi
chown root:root "$base_dir/shared/.env"
chmod 600 "$base_dir/shared/.env"

install -o root -g root -m 0755 \
  "$script_dir/task-management-staging-deploy" \
  /usr/local/sbin/task-management-staging-deploy

cat > /etc/sudoers.d/task-management-staging <<EOF
$deploy_account ALL=(root) NOPASSWD: /usr/local/sbin/task-management-staging-deploy *
EOF
chmod 440 /etc/sudoers.d/task-management-staging
visudo --check --file=/etc/sudoers.d/task-management-staging

cat > "/etc/nginx/sites-available/$domain" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $domain;

    client_max_body_size 32k;

    location / {
        proxy_pass http://127.0.0.1:3200;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF
ln -sfn "/etc/nginx/sites-available/$domain" "/etc/nginx/sites-enabled/$domain"
nginx -t
systemctl reload nginx

echo "Staging setup complete"
