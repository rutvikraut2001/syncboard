#!/bin/bash
set -euo pipefail

# ============================================================
# SyncBoard VPS Deployment Script
# Run on a fresh Ubuntu 22.04+ VPS as root or with sudo
#
# Before running:
# 1. Point DNS (Cloudflare) A records:
#    - syncboard.rutvikraut.com  → YOUR_VPS_IP
#    - syncboard-api.rutvikraut.com → YOUR_VPS_IP
#    (Enable orange-cloud proxy, set SSL mode to "Full")
#
# 2. Set your DB password below
# ============================================================

APP_DIR="/home/deploy/syncboard"
DB_PASSWORD="CHANGE_THIS_TO_A_STRONG_PASSWORD"
REPO_URL="YOUR_GIT_REPO_URL"  # e.g. git@github.com:user/repo.git

echo "==> Installing system dependencies..."
apt-get update
apt-get install -y curl git nginx postgresql postgresql-contrib

# Install Node.js 20
if ! command -v node &>/dev/null; then
  echo "==> Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

# Install PM2
if ! command -v pm2 &>/dev/null; then
  echo "==> Installing PM2..."
  npm install -g pm2
fi

# Create deploy user if not exists
if ! id "deploy" &>/dev/null; then
  echo "==> Creating deploy user..."
  useradd -m -s /bin/bash deploy
fi

# ---- PostgreSQL Setup ----
echo "==> Setting up PostgreSQL..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='syncboard'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER syncboard WITH PASSWORD '${DB_PASSWORD}';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='syncboard'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE syncboard OWNER syncboard;"

# ---- App Setup ----
echo "==> Setting up application..."
mkdir -p "$APP_DIR/logs"

if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO_URL" "$APP_DIR"
else
  cd "$APP_DIR" && git pull
fi

cd "$APP_DIR"
chown -R deploy:deploy "$APP_DIR"

# Update .env.production with actual DB password
sudo -u deploy sed -i "s/CHANGE_THIS_DB_PASSWORD/${DB_PASSWORD}/" .env.production

# Install dependencies & build
sudo -u deploy bash -c "cd $APP_DIR && npm ci"
sudo -u deploy bash -c "cd $APP_DIR && cp .env.production .env"
sudo -u deploy bash -c "cd $APP_DIR && npx prisma generate"
sudo -u deploy bash -c "cd $APP_DIR && npx prisma db push"
sudo -u deploy bash -c "cd $APP_DIR && npm run build"

# Seed database (optional, only on first deploy)
echo "==> Seeding database (skip if already seeded)..."
sudo -u deploy bash -c "cd $APP_DIR && npm run db:seed" || echo "Seed skipped (may already exist)"

# ---- Nginx Setup ----
echo "==> Configuring Nginx..."
cp "$APP_DIR/deploy/nginx.conf" /etc/nginx/sites-available/syncboard
ln -sf /etc/nginx/sites-available/syncboard /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# ---- PM2 Setup ----
echo "==> Starting application with PM2..."
sudo -u deploy bash -c "cd $APP_DIR && pm2 start ecosystem.config.cjs"
sudo -u deploy bash -c "pm2 save"

# Auto-start PM2 on reboot
env PATH=$PATH:/usr/bin pm2 startup systemd -u deploy --hp /home/deploy

echo ""
echo "========================================="
echo "  Deployment complete!"
echo "========================================="
echo ""
echo "  Frontend: https://syncboard.rutvikraut.com"
echo "  Backend:  https://syncboard-api.rutvikraut.com"
echo ""
echo "  PM2 commands:"
echo "    pm2 status          - Check process status"
echo "    pm2 logs            - View logs"
echo "    pm2 restart all     - Restart all processes"
echo ""
echo "  To redeploy after code changes:"
echo "    cd $APP_DIR"
echo "    git pull"
echo "    npm ci"
echo "    npm run build"
echo "    pm2 restart all"
echo "========================================="
