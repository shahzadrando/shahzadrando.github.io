# WhatsApp AI Automation with Venom Bot & n8n

A complete guide to setting up an AI-powered WhatsApp chatbot using Venom Bot and n8n automation platform with Google Gemini AI.

![WhatsApp Automation](https://img.shields.io/badge/WhatsApp-Automation-25D366?style=for-the-badge&logo=whatsapp)
![n8n](https://img.shields.io/badge/n8n-Workflow-FF6D5A?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js)

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Prerequisites](#prerequisites)
4. [Part 1: Venom Bot Setup](#part-1-venom-bot-setup)
5. [Part 2: n8n Setup](#part-2-n8n-setup)
6. [Part 3: Google Gemini API Setup](#part-3-google-gemini-api-setup)
7. [Part 4: Google Docs Knowledge Base](#part-4-google-docs-knowledge-base)
8. [Part 5: Workflow Configuration](#part-5-workflow-configuration)
9. [Part 6: Testing & Deployment](#part-6-testing--deployment)
10. [Troubleshooting](#troubleshooting)
11. [Security Best Practices](#security-best-practices)

---

## Overview

This automation system connects:
- **Venom Bot**: Self-hosted WhatsApp Web automation
- **n8n**: Workflow automation platform
- **Google Gemini**: AI for intelligent responses
- **Google Docs/Sheets**: Knowledge base for context

### Who This Is For

| User Type | Use Case |
|-----------|----------|
| 🏪 **Small Business Owners** | 24/7 customer service without Meta's Business API costs |
| 👨‍💻 **Freelancers & Developers** | Build and monetize intelligent bots |
| 🛒 **Online Sellers** | Handle FAQs, orders, and inquiries on autopilot |
| 📣 **Marketers** | Deploy campaign bots with personalized responses |
| 🔧 **Builders & Hackers** | Experiment with WhatsApp automation |

### Key Features

- ✅ Receive and send WhatsApp messages automatically
- ✅ AI-powered intelligent responses using Google Gemini
- ✅ Conversation memory for context-aware replies
- ✅ Knowledge base integration via Google Docs
- ✅ Error handling and fallback responses
- ✅ No WhatsApp Business API approval needed

---

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   WhatsApp      │────▶│   Venom Bot     │────▶│    n8n          │
│   User          │     │   (Node.js)     │     │   Workflow      │
└─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                          │
                        ┌─────────────────┐               │
                        │  Google Gemini  │◀──────────────┤
                        │      AI         │               │
                        └─────────────────┘               │
                                                          │
                        ┌─────────────────┐               │
                        │  Google Docs    │◀──────────────┘
                        │ (Knowledge Base)│
                        └─────────────────┘
```

**Flow:**
1. User sends message to WhatsApp
2. Venom Bot receives message via WhatsApp Web
3. Venom Bot forwards message to n8n webhook
4. n8n processes message, fetches knowledge base
5. AI Agent (Gemini) generates contextual response
6. Response sent back through Venom Bot to user

---

## Prerequisites

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | v18+ | Runtime for Venom Bot |
| npm | v8+ | Package manager |
| PM2 | Latest | Process manager |
| n8n | Latest | Automation platform |
| Chrome/Chromium | Latest | WhatsApp Web rendering |

### Required Accounts

- Google Cloud account (for Gemini API)
- Google account (for Docs/Sheets)
- VPS/Server with public IP (for production)

### Server Requirements

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| CPU | 1 vCPU | 2 vCPU |
| RAM | 2 GB | 4 GB |
| Storage | 20 GB | 40 GB |
| OS | Ubuntu 20.04+ | Ubuntu 22.04 LTS |

---

## Part 1: Venom Bot Setup

### Step 1.1: Server Preparation

Connect to your server and update packages:

```bash
# Connect via SSH
ssh your_username@your_server_ip

# Update system packages
sudo apt update && sudo apt upgrade -y

# Install essential tools
sudo apt install -y curl wget git build-essential
```

### Step 1.2: Install Node.js

```bash
# Install Node.js 18.x LTS
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node -v  # Should show v18.x.x
npm -v   # Should show 8.x.x or higher
```

### Step 1.3: Install Chrome/Chromium Dependencies

Venom Bot requires a headless browser:

```bash
# Install Chromium and dependencies
sudo apt install -y chromium-browser

# Install required libraries for puppeteer
sudo apt install -y \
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
    libgtk-3-0
```

### Step 1.4: Install PM2

```bash
# Install PM2 globally
sudo npm install -g pm2

# Enable PM2 to start on boot
pm2 startup systemd
# Follow the instructions displayed
```

### Step 1.5: Create Bot Directory

```bash
# Create dedicated directory
mkdir -p ~/venom-whatsapp-bot
cd ~/venom-whatsapp-bot

# Initialize npm project
npm init -y
```

### Step 1.6: Install Venom Bot Dependencies

```bash
# Install venom-bot and required packages
npm install venom-bot express dotenv cors body-parser axios
```

### Step 1.7: Create Bot Server File

Create the main bot file `index.js`:

```bash
nano index.js
```

Copy the complete code from [venom-bot/index.js](./venom-bot/index.js) in this repository.

### Step 1.8: Create Environment Configuration

```bash
nano .env
```

Add the following configuration:

```env
# Server Configuration
PORT=3000
HOST=0.0.0.0

# n8n Webhook Configuration
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/whatsapp-incoming

# Security
API_SECRET_KEY=your-secure-secret-key-here

# Bot Configuration
BOT_SESSION_NAME=venom-whatsapp-bot
BUSINESS_NAME=Your Business Name

# Logging
LOG_LEVEL=info
```

### Step 1.9: Start the Bot

```bash
# Start with PM2
pm2 start index.js --name venom-whatsapp-bot

# Save PM2 configuration
pm2 save

# View logs
pm2 logs venom-whatsapp-bot
```

### Step 1.10: Link WhatsApp

1. Watch the logs: `pm2 logs venom-whatsapp-bot`
2. A QR code will appear in the terminal
3. Open WhatsApp on your phone
4. Go to **Settings** → **Linked Devices** → **Link a Device**
5. Scan the QR code
6. Wait for "WhatsApp client is ready!" message

### Step 1.11: Verify Bot is Running

```bash
# Check PM2 status
pm2 status

# Test the health endpoint
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "whatsappConnected": true,
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

## Part 2: n8n Setup

### Option A: Self-Hosted n8n (Recommended)

#### Step 2.1: Install n8n via npm

```bash
# Install n8n globally
sudo npm install -g n8n

# Create n8n data directory
mkdir -p ~/.n8n
```

#### Step 2.2: Configure n8n Environment

```bash
nano ~/.n8n/.env
```

Add configuration:

```env
# Basic Configuration
N8N_HOST=0.0.0.0
N8N_PORT=5678
N8N_PROTOCOL=https
WEBHOOK_URL=https://your-domain.com/

# Security
N8N_BASIC_AUTH_ACTIVE=true
N8N_BASIC_AUTH_USER=admin
N8N_BASIC_AUTH_PASSWORD=your-secure-password

# Database (SQLite by default, PostgreSQL recommended for production)
DB_TYPE=sqlite

# Timezone
GENERIC_TIMEZONE=Africa/Lagos
```

#### Step 2.3: Start n8n with PM2

```bash
# Start n8n
pm2 start n8n --name n8n

# Save configuration
pm2 save
```

#### Step 2.4: Setup Reverse Proxy (Nginx)

```bash
sudo apt install nginx -y

sudo nano /etc/nginx/sites-available/n8n
```

Add configuration:

```nginx
server {
    listen 80;
    server_name your-n8n-domain.com;

    location / {
        proxy_pass http://localhost:5678;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/n8n /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### Step 2.5: Setup SSL (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-n8n-domain.com
```

### Option B: n8n Cloud

1. Sign up at [n8n.cloud](https://n8n.cloud)
2. Create a new instance
3. Note your webhook URL: `https://your-instance.app.n8n.cloud/webhook/`

---

## Part 3: Google Gemini API Setup

### Step 3.1: Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Create API key"**
4. Copy and save the API key securely

### Step 3.2: Configure in n8n

1. Open n8n dashboard
2. Go to **Settings** → **Credentials**
3. Click **"Add Credential"**
4. Search for **"Google Gemini (PaLM) API"**
5. Enter your API key
6. Click **"Save"**

### Step 3.3: Test the Connection

Create a simple test workflow:
1. Add a **Manual Trigger** node
2. Add a **Google Gemini Chat Model** node
3. Connect and configure with your credentials
4. Execute to verify it works

---

## Part 4: Google Docs Knowledge Base

### Step 4.1: Create Knowledge Base Document

1. Go to [Google Docs](https://docs.google.com)
2. Create a new document
3. Structure your knowledge base:

```markdown
# Company Knowledge Base

## About Us
[Your company description]

## Products & Services
- Product 1: Description, Price
- Product 2: Description, Price

## FAQs
Q: Common question 1?
A: Answer 1

Q: Common question 2?
A: Answer 2

## Contact Information
- Phone: +xxx-xxx-xxxx
- Email: info@company.com
- Address: Your address

## Operating Hours
Monday - Saturday: 8:00 AM - 6:00 PM
```

### Step 4.2: Get Document ID

From the URL: `https://docs.google.com/document/d/DOCUMENT_ID_HERE/edit`

Copy the `DOCUMENT_ID_HERE` part.

### Step 4.3: Configure Google Docs API in n8n

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable **Google Docs API**
4. Create OAuth 2.0 credentials:
   - Go to **APIs & Services** → **Credentials**
   - Click **"Create Credentials"** → **"OAuth client ID"**
   - Select **"Web application"**
   - Add redirect URI: `https://your-n8n-domain.com/rest/oauth2-credential/callback`
5. Download the credentials JSON

### Step 4.4: Add Google Docs Credential in n8n

1. In n8n, go to **Settings** → **Credentials**
2. Add **"Google Docs OAuth2 API"**
3. Enter Client ID and Client Secret
4. Click **"Connect"** and authorize

---

## Part 5: Workflow Configuration

### Step 5.1: Import the Workflow

1. Open n8n dashboard
2. Click **"Add Workflow"** → **"Import from File"**
3. Upload the [n8n-workflow.json](./n8n-workflow/n8n-workflow.json) file

### Step 5.2: Configure Webhook Node

1. Open the **Webhook** node
2. Note the webhook URL (e.g., `https://your-n8n.com/webhook/whatsapp-incoming`)
3. Set **"Respond"** to **"Using 'Respond to Webhook' Node"**

### Step 5.3: Update Venom Bot URL

Update the `.env` file in your Venom Bot:

```env
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/whatsapp-incoming
```

### Step 5.4: Configure Google Docs Node

1. Open the **"Get Knowledge Base"** node
2. Select your Google Docs credential
3. Enter your Document ID

### Step 5.5: Configure AI Agent

1. Open the **"AI Agent"** node
2. Update the **System Message** with your business information:

```
You are a customer service representative for [Your Business Name].
[Add your company details, products, services, FAQs, etc.]
```

### Step 5.6: Configure Send to WhatsApp Node

1. Open the **"Send to WhatsApp"** node
2. Update the URL to your Venom Bot server:
   ```
   http://YOUR_VENOM_BOT_IP:3000/webhook/send-message
   ```
3. Configure Bearer Auth with your API_SECRET_KEY

### Step 5.7: Configure Simple Memory

1. Open the **"Simple Memory"** node
2. Ensure Session Key is set to:
   ```
   ={{ $("Process Message").first().json.from }}
   ```
3. Set Context Window Length (default: 10 messages)

### Step 5.8: Activate the Workflow

1. Click **"Save"**
2. Toggle **"Active"** to ON
3. The workflow is now listening for messages

---

## Part 6: Testing & Deployment

### Step 6.1: Test the Webhook

```bash
# Test from your server
curl -X POST https://your-n8n.com/webhook/whatsapp-incoming \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-api-secret-key" \
  -d '{
    "body": {
      "from": "1234567890@c.us",
      "message": "Hello, what are your products?",
      "messageType": "text",
      "timestamp": "2024-01-15T10:30:00.000Z",
      "businessName": "Test Business"
    }
  }'
```

### Step 6.2: Test End-to-End

1. Send a message to your WhatsApp number
2. Check Venom Bot logs: `pm2 logs venom-whatsapp-bot`
3. Check n8n execution history
4. Verify response is received

### Step 6.3: Monitor & Logs

```bash
# Venom Bot logs
pm2 logs venom-whatsapp-bot

# n8n logs
pm2 logs n8n

# Real-time monitoring
pm2 monit
```

### Step 6.4: Production Checklist

- [ ] SSL certificates configured
- [ ] Firewall rules set (allow only required ports)
- [ ] PM2 startup configured
- [ ] Log rotation enabled
- [ ] Backup strategy in place
- [ ] Error alerting configured
- [ ] Rate limiting implemented

---

## Troubleshooting

### Common Issues

#### 1. QR Code Not Appearing

```bash
# Check Chromium installation
chromium-browser --version

# Reinstall puppeteer
cd ~/venom-whatsapp-bot
rm -rf node_modules
npm install
```

#### 2. WhatsApp Disconnected

```bash
# Delete session and re-authenticate
rm -rf ~/venom-whatsapp-bot/tokens
pm2 restart venom-whatsapp-bot
```

#### 3. Webhook Not Receiving Messages

- Verify n8n workflow is **Active**
- Check webhook URL in Venom Bot `.env`
- Test webhook directly with curl
- Check firewall allows incoming connections

#### 4. AI Not Responding

- Verify Gemini API key is valid
- Check API quota/limits
- Review n8n execution logs

#### 5. Memory Issues

```bash
# Increase Node.js memory
pm2 start index.js --name venom-whatsapp-bot --node-args="--max-old-space-size=4096"
```

### Debug Mode

Enable verbose logging:

```bash
# In Venom Bot
LOG_LEVEL=debug pm2 restart venom-whatsapp-bot

# Check detailed logs
pm2 logs venom-whatsapp-bot --lines 100
```

---

## Security Best Practices

### 1. API Authentication

Always use Bearer tokens:

```javascript
// In Venom Bot
if (req.headers.authorization !== `Bearer ${process.env.API_SECRET_KEY}`) {
  return res.status(401).json({ error: 'Unauthorized' });
}
```

### 2. Rate Limiting

Implement rate limiting to prevent abuse:

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use(limiter);
```

### 3. Input Validation

Always validate incoming data:

```javascript
if (!message || message.length > 1000) {
  return res.status(400).json({ error: 'Invalid message' });
}
```

### 4. Environment Variables

Never commit `.env` files:

```bash
echo ".env" >> .gitignore
```

### 5. Firewall Configuration

```bash
# Allow only necessary ports
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 3000/tcp  # Venom Bot (restrict to n8n IP if possible)
sudo ufw enable
```

---

## File Structure

```
.
├── README.md                          # This guide
├── venom-bot/
│   ├── index.js                       # Main bot server
│   ├── package.json                   # Dependencies
│   └── .env.example                   # Environment template
├── n8n-workflow/
│   └── n8n-workflow.json              # n8n workflow export
└── docs/
    └── knowledge-base-template.md     # Knowledge base template
```

---

## Support & Resources

- [Venom Bot Documentation](https://github.com/orkestral/venom)
- [n8n Documentation](https://docs.n8n.io/)
- [Google Gemini API](https://ai.google.dev/)
- [Google Docs API](https://developers.google.com/docs/api)

---

## License

This project is for educational purposes. Please ensure compliance with WhatsApp's Terms of Service for your use case.

---

## Changelog

- **v1.0.0** - Initial release with complete setup guide
