# Quick Start Guide

Get your WhatsApp AI Bot running in under 30 minutes!

## Prerequisites Checklist

- [ ] VPS/Server with Ubuntu 20.04+ (minimum 2GB RAM)
- [ ] SSH access to your server
- [ ] Domain name (optional but recommended for n8n)
- [ ] Google account (for Gemini API and Google Docs)

---

## Step 1: Server Setup (5 minutes)

SSH into your server and run:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Chrome dependencies
sudo apt install -y chromium-browser libnss3 libatk1.0-0 libatk-bridge2.0-0 \
    libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
    libxrandr2 libgbm1 libasound2 libpangocairo-1.0-0 libgtk-3-0

# Install PM2
sudo npm install -g pm2 n8n

# Enable PM2 startup
pm2 startup systemd
```

---

## Step 2: Setup Venom Bot (10 minutes)

```bash
# Create directory and clone
mkdir -p ~/venom-whatsapp-bot && cd ~/venom-whatsapp-bot

# Initialize project
npm init -y

# Install dependencies
npm install venom-bot express dotenv cors body-parser axios

# Create the bot file (copy from repository)
# Or download directly:
curl -o index.js https://raw.githubusercontent.com/YOUR_REPO/main/venom-bot/index.js
```

Create `.env` file:

```bash
cat > .env << 'EOF'
PORT=3000
HOST=0.0.0.0
N8N_WEBHOOK_URL=https://YOUR_N8N_DOMAIN/webhook/whatsapp-incoming
API_SECRET_KEY=your-super-secret-key-change-this
BOT_SESSION_NAME=my-whatsapp-bot
BUSINESS_NAME=My Business
LOG_LEVEL=info
EOF
```

Start the bot:

```bash
pm2 start index.js --name venom-bot
pm2 logs venom-bot
# Scan the QR code with your WhatsApp
```

---

## Step 3: Setup n8n (5 minutes)

```bash
# Start n8n with PM2
pm2 start n8n --name n8n

# Save PM2 configuration
pm2 save

# Access n8n at http://YOUR_SERVER_IP:5678
```

---

## Step 4: Get Google Gemini API Key (2 minutes)

1. Go to: https://makersuite.google.com/app/apikey
2. Click "Create API key"
3. Copy the key

---

## Step 5: Create Google Docs Knowledge Base (5 minutes)

1. Go to https://docs.google.com
2. Create new document
3. Copy content from `docs/knowledge-base-template.md`
4. Customize for your business
5. Copy Document ID from URL

---

## Step 6: Import & Configure n8n Workflow (5 minutes)

1. Open n8n: `http://YOUR_SERVER_IP:5678`
2. Click "Add Workflow" → "Import from File"
3. Upload `n8n-workflow/n8n-workflow.json`

Configure these nodes:

### a) Credentials
- Add "Google Gemini API" credential with your API key
- Add "Google Docs OAuth2" credential
- Add "HTTP Bearer Auth" credential with your API_SECRET_KEY

### b) Update Nodes
- **Get Knowledge Base**: Enter your Google Doc ID
- **Send to WhatsApp**: Update URL to `http://YOUR_VENOM_BOT_IP:3000/webhook/send-message`
- **Send Error Response**: Same URL as above
- **AI Agent**: Customize the system prompt

### c) Update Venom Bot
Update `.env` with your n8n webhook URL:
```bash
nano ~/venom-whatsapp-bot/.env
# Change N8N_WEBHOOK_URL to your actual n8n webhook URL
pm2 restart venom-bot
```

---

## Step 7: Activate & Test (2 minutes)

1. In n8n, toggle the workflow to "Active"
2. Send a message to your WhatsApp number
3. Watch the magic happen! 🎉

---

## Quick Commands Reference

```bash
# Venom Bot
pm2 logs venom-bot      # View logs
pm2 restart venom-bot   # Restart bot
pm2 stop venom-bot      # Stop bot
curl http://localhost:3000/health  # Check health

# n8n
pm2 logs n8n            # View logs
pm2 restart n8n         # Restart n8n

# Both
pm2 status              # Check all processes
pm2 monit               # Real-time monitoring

# Clear WhatsApp session (if needed)
rm -rf ~/venom-whatsapp-bot/tokens
pm2 restart venom-bot
```

---

## Common Issues

| Issue | Solution |
|-------|----------|
| QR code not appearing | Install chromium dependencies |
| WhatsApp disconnected | Delete `tokens` folder and restart |
| n8n webhook not receiving | Check workflow is active, verify URL |
| AI not responding | Verify Gemini API key is valid |
| Messages not sending | Check API_SECRET_KEY matches in both systems |

---

## Security Reminders

1. **Change the API_SECRET_KEY** to a strong, random value
2. **Use HTTPS** for n8n in production (setup Nginx + SSL)
3. **Configure firewall** to only allow necessary ports
4. **Never commit `.env` files** to version control

---

## Need Help?

Check the full documentation in `README.md` or raise an issue in the repository.

Happy automating! 🚀
