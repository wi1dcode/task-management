#!/usr/bin/env bash
set -euo pipefail

deploy_key_file="${1:?Usage: server-setup.sh DEPLOY_PUBLIC_KEY REVIEW_PUBLIC_KEY EMAIL}"
review_key_file="${2:?Usage: server-setup.sh DEPLOY_PUBLIC_KEY REVIEW_PUBLIC_KEY EMAIL}"
email="${3:?Usage: server-setup.sh DEPLOY_PUBLIC_KEY REVIEW_PUBLIC_KEY EMAIL}"
deploy_account="${DEPLOY_ACCOUNT:?Set DEPLOY_ACCOUNT}"
review_account="${REVIEW_ACCOUNT:?Set REVIEW_ACCOUNT}"
domain="examen.wildcode.fr"
base_dir="/srv/task-management"
script_dir="$(cd "$(dirname "$0")" && pwd)"

[ "$(id -u)" -eq 0 ] || { echo "Run as root" >&2; exit 1; }
[ -s "$deploy_key_file" ] || { echo "Deploy public key not found" >&2; exit 2; }
[ -s "$review_key_file" ] || { echo "Review public key not found" >&2; exit 3; }
[[ "$deploy_account" =~ ^[a-z_][a-z0-9_-]*$ ]] || { echo "Invalid deploy account" >&2; exit 4; }
[[ "$review_account" =~ ^[a-z_][a-z0-9_-]*$ ]] || { echo "Invalid review account" >&2; exit 5; }

apt-get update
apt-get install -y ca-certificates curl nginx certbot python3-certbot-nginx rsync sudo
if ! docker compose version >/dev/null 2>&1; then
  apt-get install -y docker.io docker-compose-v2 || apt-get install -y docker.io docker-compose-plugin
fi
systemctl enable --now docker nginx

id "$deploy_account" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$deploy_account"
id "$review_account" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$review_account"
passwd --lock "$deploy_account" >/dev/null
passwd --lock "$review_account" >/dev/null

deploy_home="$(getent passwd "$deploy_account" | cut -d: -f6)"
review_home="$(getent passwd "$review_account" | cut -d: -f6)"

install -d -o root -g root -m 0755 "$base_dir" "$base_dir/releases"
install -d -o "$deploy_account" -g "$deploy_account" -m 0750 "$base_dir/incoming"
install -d -o root -g root -m 0750 "$base_dir/shared"

if [ ! -f "$base_dir/shared/.env" ]; then
  umask 077
  cat > "$base_dir/shared/.env" <<EOF
APP_HOST=127.0.0.1
APP_PORT=3100
CLIENT_ORIGINS=https://$domain
COOKIE_SECURE=true
LOG_LEVEL=info
MONGO_DATABASE=task_management
MONGO_ROOT_USERNAME=task_root
MONGO_ROOT_PASSWORD=$(openssl rand -hex 32)
MONGO_APP_USERNAME=task_app
MONGO_APP_PASSWORD=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -base64 48)
EOF
fi
chown root:root "$base_dir/shared/.env"
chmod 600 "$base_dir/shared/.env"

install -o root -g root -m 0755 "$script_dir/task-management-deploy" /usr/local/sbin/task-management-deploy
install -o root -g root -m 0755 "$script_dir/task-management-review" /usr/local/sbin/task-management-review
install -o root -g root -m 0755 "$script_dir/examen-review-shell" /usr/local/bin/examen-review-shell

cat > /etc/sudoers.d/task-management <<EOF
$deploy_account ALL=(root) NOPASSWD: /usr/local/sbin/task-management-deploy *
$review_account ALL=(root) NOPASSWD: /usr/local/sbin/task-management-review *
EOF
chmod 440 /etc/sudoers.d/task-management
visudo --check --file=/etc/sudoers.d/task-management

install -d -o "$deploy_account" -g "$deploy_account" -m 0700 "$deploy_home/.ssh"
printf 'restrict %s\n' "$(cat "$deploy_key_file")" > "$deploy_home/.ssh/authorized_keys"
chown "$deploy_account:$deploy_account" "$deploy_home/.ssh/authorized_keys"
chmod 600 "$deploy_home/.ssh/authorized_keys"

install -d -o "$review_account" -g "$review_account" -m 0700 "$review_home/.ssh"
printf 'restrict,command="/usr/local/bin/examen-review-shell" %s\n' "$(cat "$review_key_file")" > "$review_home/.ssh/authorized_keys"
chown "$review_account:$review_account" "$review_home/.ssh/authorized_keys"
chmod 600 "$review_home/.ssh/authorized_keys"

cat > "/etc/nginx/sites-available/$domain" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $domain;

    client_max_body_size 32k;

    location / {
        proxy_pass http://127.0.0.1:3100;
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

if [ ! -d "/etc/letsencrypt/live/$domain" ]; then
  certbot --nginx -d "$domain" --non-interactive --agree-tos --redirect -m "$email"
fi

echo "Server setup complete"
