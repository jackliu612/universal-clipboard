#!/usr/bin/env bash

set -Eeuo pipefail

# ==========================================
# Configuration
# ==========================================

APP_NAME="clipboard"

# Linux application user
APP_USER="clipboard-site"
APP_GROUP="clipboard-site"

# Git repository location
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Production directories
APP_DIR="/opt/websites/$APP_NAME"
WEB_DIR="/var/www/$APP_NAME"
DATA_DIR="/var/lib/$APP_NAME"

# Production environment
ENV_FILE="/etc/websites/$APP_NAME.env"

# Node.js
NODE="/usr/bin/node"
NPM="/usr/bin/npm"

# Backend entry point
BACKEND_ENTRY="backend/server.js"

# ==========================================
# Helpers
# ==========================================

log() {
    echo
    echo "=========================================="
    echo "==> $1"
    echo "=========================================="
}

fail() {
    echo
    echo "ERROR: $1" >&2
    exit 1
}

# ==========================================
# Preflight checks
# ==========================================

log "Checking deployment environment"

[[ "$EUID" -eq 0 ]] ||
    fail "Run this script using sudo: sudo ./deploy.sh"

command -v rsync >/dev/null 2>&1 ||
    fail "rsync is missing. Install with: sudo apt install rsync"

[[ -x "$NODE" ]] ||
    fail "Node.js not found: $NODE"

[[ -x "$NPM" ]] ||
    fail "npm not found: $NPM"

[[ -d "$REPO_ROOT/.git" ]] ||
    fail "Not a Git repository"

[[ -d "$REPO_ROOT/frontend" ]] ||
    fail "Frontend directory missing"

[[ -d "$REPO_ROOT/backend" ]] ||
    fail "Backend directory missing"

[[ -f "$REPO_ROOT/package.json" ]] ||
    fail "package.json missing"

[[ -f "$REPO_ROOT/package-lock.json" ]] ||
    fail "package-lock.json missing"

[[ -f "$REPO_ROOT/$BACKEND_ENTRY" ]] ||
    fail "Backend entry point missing: $BACKEND_ENTRY"

[[ -f "$ENV_FILE" ]] ||
    fail "Production environment file missing: $ENV_FILE"

id "$APP_USER" >/dev/null 2>&1 ||
    fail "Application user does not exist: $APP_USER"

# ==========================================
# Check Git working tree
# ==========================================

log "Checking Git repository"

if [[ -n "$(git -C "$REPO_ROOT" status --porcelain)" ]]; then
    fail "Git working tree is dirty. Commit or stash changes first."
fi

# ==========================================
# Create production directories
# ==========================================

log "Creating production directories"

mkdir -p "$APP_DIR"
mkdir -p "$WEB_DIR"
mkdir -p "$DATA_DIR"

# ==========================================
# Stop backend
# ==========================================

log "Stopping backend service"

systemctl stop "$APP_NAME-site.service" || true

# ==========================================
# Deploy backend
# ==========================================

log "Copying backend files"

rsync -a --delete \
    "$REPO_ROOT/backend/" \
    "$APP_DIR/backend/"

# Copy root-level Node.js configuration
cp "$REPO_ROOT/package.json" "$APP_DIR/"
cp "$REPO_ROOT/package-lock.json" "$APP_DIR/"

# ==========================================
# Install production dependencies
# ==========================================

log "Installing production dependencies"

chown -R "$APP_USER:$APP_GROUP" "$APP_DIR"

cd "$APP_DIR"

runuser -u "$APP_USER" -- \
    "$NPM" ci --omit=dev

# ==========================================
# Set backend ownership
# ==========================================

log "Setting backend permissions"

chown -R root:root "$APP_DIR"

find "$APP_DIR" -type d -exec chmod 755 {} \;
find "$APP_DIR" -type f -exec chmod 644 {} \;

# ==========================================
# Deploy frontend
# ==========================================

log "Deploying frontend"

rsync -a --delete \
    "$REPO_ROOT/frontend/" \
    "$WEB_DIR/"

chown -R root:root "$WEB_DIR"

find "$WEB_DIR" -type d -exec chmod 755 {} \;
find "$WEB_DIR" -type f -exec chmod 644 {} \;

# ==========================================
# Persistent data permissions
# ==========================================

log "Setting persistent data permissions"

chown -R "$APP_USER:$APP_GROUP" "$DATA_DIR"

chmod 700 "$DATA_DIR"

# ==========================================
# Restart backend
# ==========================================

log "Starting backend service"

systemctl start "$APP_NAME-site.service"

if ! systemctl is-active --quiet "$APP_NAME-site.service"; then
    systemctl status "$APP_NAME-site.service" --no-pager || true
    fail "Backend failed to start. Check journalctl."
fi

# ==========================================
# Complete
# ==========================================

log "Deployment completed successfully!"

echo
echo "Frontend: $WEB_DIR"
echo "Backend:  $APP_DIR"
echo "Data:     $DATA_DIR"
echo "Config:   $ENV_FILE"
echo