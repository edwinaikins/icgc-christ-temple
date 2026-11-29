#!/usr/bin/env bash
# ICGC Christ Temple CMS — one-time VM provisioning (run ON the VM).
#
#   export CMS_DOMAIN="cms.example.org"                      # domain pointed at this VM
#   export DATABASE_URL="postgresql://user:pass@host:5432/icgc_ct?sslmode=require"
#   export ADMIN_EMAIL="you@example.com"
#   export ADMIN_PASSWORD="a-strong-temporary-password"
#   export CORS_ORIGINS="https://ct.centralgospel.com,https://<your-vercel-app>.vercel.app"
#   ./deploy/setup-vm.sh
#
# Safe to re-run: it never overwrites an existing .env.
# Assumes Node 20 + nginx are already installed (they are if De Elites runs on this VM).

set -euo pipefail

APP_DIR="$HOME/apps/icgc-ct-cms"
UPLOADS_DIR="$HOME/apps/icgc-ct-uploads"   # outside APP_DIR so deploys never touch it
SERVICE=icgc-ct-cms
HERE="$(cd "$(dirname "$0")" && pwd)"

: "${CMS_DOMAIN:?Set CMS_DOMAIN first, e.g. export CMS_DOMAIN=cms.example.org}"

if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
command -v nginx >/dev/null 2>&1 || { sudo apt-get update -y && sudo apt-get install -y nginx; }

echo "==> Creating $APP_DIR and $UPLOADS_DIR"
mkdir -p "$APP_DIR" "$UPLOADS_DIR"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "==> Writing $APP_DIR/.env"
  cat > "$APP_DIR/.env" <<ENV
NODE_ENV=production
PORT=3100
DATABASE_URL="${DATABASE_URL:-postgresql://REPLACE_ME}"
JWT_SECRET="$(openssl rand -hex 48)"
ADMIN_EMAIL="${ADMIN_EMAIL:-}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"
ADMIN_NAME="Site Administrator"
CORS_ORIGINS="${CORS_ORIGINS:-https://ct.centralgospel.com}"
UPLOADS_DIR="$UPLOADS_DIR"
# Optional email notifications for new website messages:
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
NOTIFY_EMAIL=
ENV
  chmod 600 "$APP_DIR/.env"
  [ -z "${DATABASE_URL:-}" ] && echo "!! DATABASE_URL not set — edit $APP_DIR/.env before the first deploy."
  [ -z "${ADMIN_PASSWORD:-}" ] && echo "!! ADMIN_EMAIL/ADMIN_PASSWORD not set — the first admin won't be created automatically."
else
  echo "==> $APP_DIR/.env exists — leaving it untouched"
fi

echo "==> Installing systemd user service"
mkdir -p "$HOME/.config/systemd/user"
cp "$HERE/icgc-ct-cms.service" "$HOME/.config/systemd/user/$SERVICE.service"
sudo loginctl enable-linger "$(whoami)"
systemctl --user daemon-reload
systemctl --user enable "$SERVICE"

echo "==> Configuring nginx for $CMS_DOMAIN"
sed "s/CMS_DOMAIN/$CMS_DOMAIN/" "$HERE/nginx-cms.conf" | sudo tee "/etc/nginx/sites-available/$SERVICE" >/dev/null
sudo ln -sf "/etc/nginx/sites-available/$SERVICE" "/etc/nginx/sites-enabled/$SERVICE"
sudo nginx -t && sudo systemctl reload nginx

echo
echo "Done. Next:"
echo "  1. Point $CMS_DOMAIN (A record) at this VM's IP."
echo "  2. sudo certbot --nginx -d $CMS_DOMAIN"
echo "  3. Push to main (or run the 'Deploy CMS' workflow) — CI builds and starts the service."
echo "  4. After first sign-in, remove ADMIN_PASSWORD from $APP_DIR/.env."
