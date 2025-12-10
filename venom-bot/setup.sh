#!/bin/bash

# ===========================================
# Venom WhatsApp Bot - Server Setup Script
# ===========================================
# This script automates the setup of the Venom WhatsApp Bot
# on a fresh Ubuntu 20.04+ server
# 
# Usage: chmod +x setup.sh && ./setup.sh
# ===========================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored message
print_status() {
    echo -e "${BLUE}[*]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    print_warning "Running as root. Consider using a non-root user for security."
fi

echo ""
echo "=============================================="
echo "   Venom WhatsApp Bot - Setup Script"
echo "=============================================="
echo ""

# Step 1: Update system
print_status "Updating system packages..."
sudo apt update && sudo apt upgrade -y
print_success "System updated"

# Step 2: Install Node.js
print_status "Installing Node.js 18.x..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    print_warning "Node.js already installed: $NODE_VERSION"
else
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
    print_success "Node.js installed: $(node -v)"
fi

# Step 3: Install Chrome/Chromium dependencies
print_status "Installing Chrome dependencies..."
sudo apt install -y \
    chromium-browser \
    libnss3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libpangocairo-1.0-0 \
    libgtk-3-0 \
    fonts-liberation \
    xdg-utils
print_success "Chrome dependencies installed"

# Step 4: Install PM2
print_status "Installing PM2..."
if command -v pm2 &> /dev/null; then
    print_warning "PM2 already installed"
else
    sudo npm install -g pm2
    print_success "PM2 installed"
fi

# Step 5: Setup PM2 startup
print_status "Configuring PM2 startup..."
pm2 startup systemd -u $USER --hp $HOME
print_success "PM2 startup configured"

# Step 6: Install bot dependencies
print_status "Installing bot dependencies..."
npm install
print_success "Dependencies installed"

# Step 7: Create .env file if not exists
if [ ! -f .env ]; then
    print_status "Creating .env file..."
    
    # Generate random API key
    API_KEY=$(openssl rand -hex 32)
    
    cat > .env << EOF
# Server Configuration
PORT=3000
HOST=0.0.0.0

# n8n Webhook Configuration
N8N_WEBHOOK_URL=https://YOUR_N8N_DOMAIN/webhook/whatsapp-incoming

# Security - CHANGE THIS!
API_SECRET_KEY=${API_KEY}

# Bot Configuration
BOT_SESSION_NAME=venom-whatsapp-bot
BUSINESS_NAME=Your Business Name

# Logging
LOG_LEVEL=info
EOF
    
    print_success ".env file created"
    print_warning "IMPORTANT: Edit .env file with your actual configuration!"
    echo ""
    echo "Generated API_SECRET_KEY: ${API_KEY}"
    echo "Save this key - you'll need it for n8n configuration!"
    echo ""
else
    print_warning ".env file already exists, skipping..."
fi

# Step 8: Create tokens directory
mkdir -p tokens
print_success "Tokens directory created"

# Step 9: Setup firewall (optional)
read -p "Do you want to configure UFW firewall? (y/n) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    print_status "Configuring firewall..."
    sudo ufw allow 22/tcp
    sudo ufw allow 80/tcp
    sudo ufw allow 443/tcp
    sudo ufw allow 3000/tcp
    sudo ufw allow 5678/tcp
    sudo ufw --force enable
    print_success "Firewall configured"
fi

# Final instructions
echo ""
echo "=============================================="
echo "   Setup Complete!"
echo "=============================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Edit the .env file with your configuration:"
echo "   nano .env"
echo ""
echo "2. Update N8N_WEBHOOK_URL with your actual n8n webhook URL"
echo ""
echo "3. Start the bot:"
echo "   pm2 start index.js --name venom-whatsapp-bot"
echo ""
echo "4. View logs and scan QR code:"
echo "   pm2 logs venom-whatsapp-bot"
echo ""
echo "5. Save PM2 configuration:"
echo "   pm2 save"
echo ""
echo "Health check endpoint: http://localhost:3000/health"
echo ""
print_success "Setup script completed!"
