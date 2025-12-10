# Troubleshooting Guide

Common issues and their solutions for the WhatsApp AI Automation setup.

---

## Table of Contents

1. [Venom Bot Issues](#venom-bot-issues)
2. [n8n Issues](#n8n-issues)
3. [Google Gemini Issues](#google-gemini-issues)
4. [Google Docs Issues](#google-docs-issues)
5. [Connection Issues](#connection-issues)
6. [Performance Issues](#performance-issues)

---

## Venom Bot Issues

### QR Code Not Appearing

**Symptoms:**
- Bot starts but no QR code is displayed
- Terminal shows errors related to Chrome/Chromium

**Solutions:**

```bash
# 1. Install missing Chrome dependencies
sudo apt install -y chromium-browser libnss3 libatk1.0-0 libatk-bridge2.0-0 \
    libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
    libxrandr2 libgbm1 libasound2 libpangocairo-1.0-0 libgtk-3-0

# 2. Reinstall puppeteer
cd ~/venom-whatsapp-bot
rm -rf node_modules
npm install

# 3. Restart the bot
pm2 restart venom-whatsapp-bot
```

---

### WhatsApp Session Disconnected

**Symptoms:**
- Bot was working but suddenly stopped
- Logs show "UNPAIRED" or "DISCONNECTED"

**Solutions:**

```bash
# Clear session and re-authenticate
rm -rf ~/venom-whatsapp-bot/tokens
pm2 restart venom-whatsapp-bot
pm2 logs venom-whatsapp-bot

# Scan the new QR code with your phone
```

---

### "Session closed" or "Browser crashed"

**Symptoms:**
- Frequent disconnections
- Memory-related errors

**Solutions:**

```bash
# Increase Node.js memory limit
pm2 delete venom-whatsapp-bot
pm2 start index.js --name venom-whatsapp-bot --node-args="--max-old-space-size=4096"

# Or add swap memory to your server
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

---

### Messages Not Being Received

**Symptoms:**
- WhatsApp connected but messages aren't forwarded to n8n

**Causes & Solutions:**

1. **Check webhook URL**
   ```bash
   cat ~/venom-whatsapp-bot/.env | grep N8N_WEBHOOK_URL
   ```

2. **Test webhook manually**
   ```bash
   curl -X POST YOUR_N8N_WEBHOOK_URL \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_API_KEY" \
     -d '{"body":{"from":"test@c.us","message":"test"}}'
   ```

3. **Check n8n workflow is active**

---

### Bot Sends Messages But User Doesn't Receive

**Symptoms:**
- n8n shows successful execution
- Venom bot shows message sent
- User doesn't receive the message

**Solutions:**

1. Check if the phone number format is correct (`+1234567890@c.us`)
2. Verify the user has WhatsApp installed
3. Check if you're blocked by the user
4. WhatsApp may have rate-limited your number

---

## n8n Issues

### Webhook Not Receiving Data

**Symptoms:**
- Venom bot sends data but n8n doesn't receive it

**Solutions:**

1. **Verify workflow is active** (toggle must be ON)

2. **Check webhook URL**
   - Get the correct URL from the Webhook node
   - Update Venom bot `.env` file

3. **Test webhook directly**
   ```bash
   curl -X POST https://your-n8n.com/webhook/whatsapp-incoming \
     -H "Content-Type: application/json" \
     -d '{"body":{"from":"test","message":"hello"}}'
   ```

4. **Check n8n logs**
   ```bash
   pm2 logs n8n --lines 100
   ```

---

### "Respond to Webhook" Timeout

**Symptoms:**
- Workflow executes but returns timeout error

**Solutions:**

1. Ensure "Respond to Webhook" node is properly connected
2. Check the Webhook node has "Respond" set to "Using 'Respond to Webhook' Node"
3. Reduce AI response time or increase timeout

---

### Credentials Not Working

**Symptoms:**
- "Authentication failed" errors
- Cannot connect to Google services

**Solutions:**

1. **Re-authenticate credentials** in n8n Settings → Credentials
2. **Check OAuth redirect URI** matches your n8n domain
3. **Verify API keys** are correct and not expired

---

## Google Gemini Issues

### "API Key Invalid" Error

**Symptoms:**
- AI Agent fails with authentication error

**Solutions:**

1. **Verify API key** at https://makersuite.google.com/app/apikey
2. **Check for trailing spaces** in the credential
3. **Generate new key** if needed

---

### "Quota Exceeded" Error

**Symptoms:**
- AI works sometimes but fails with quota errors

**Solutions:**

1. **Check quota** in Google Cloud Console
2. **Implement rate limiting** in your workflow
3. **Upgrade API plan** if needed

---

### Empty or No AI Response

**Symptoms:**
- Workflow completes but AI response is empty

**Solutions:**

1. Check the Format Response node for correct output field
2. Verify the AI Agent node configuration
3. Test with a simple message first

---

## Google Docs Issues

### "Document Not Found" Error

**Symptoms:**
- Get Knowledge Base node fails

**Solutions:**

1. **Verify Document ID** - it's the long string in the URL:
   ```
   https://docs.google.com/document/d/THIS_IS_THE_DOCUMENT_ID/edit
   ```

2. **Check sharing permissions** - document must be accessible

3. **Re-authenticate** Google Docs credential

---

### Empty Knowledge Base

**Symptoms:**
- Document loads but content is empty

**Solutions:**

1. Check document actually has content
2. Verify the Extract Knowledge code node
3. Check for formatting issues in the document

---

## Connection Issues

### Venom Bot Can't Reach n8n

**Symptoms:**
- Network/connection errors when forwarding messages

**Solutions:**

```bash
# Test connectivity
curl -I https://your-n8n-domain.com/webhook/whatsapp-incoming

# Check firewall
sudo ufw status
sudo ufw allow 5678/tcp

# Check if n8n is running
pm2 status
curl http://localhost:5678/healthz
```

---

### n8n Can't Reach Venom Bot

**Symptoms:**
- "Send to WhatsApp" node fails with connection error

**Solutions:**

```bash
# From n8n server, test Venom bot
curl http://VENOM_BOT_IP:3000/health

# Check firewall on Venom bot server
sudo ufw allow 3000/tcp

# Verify Venom bot is running
pm2 status venom-whatsapp-bot
```

---

### SSL/HTTPS Issues

**Symptoms:**
- Certificate errors
- Webhooks fail with SSL errors

**Solutions:**

```bash
# Setup SSL with Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com

# For local testing, use HTTP (not recommended for production)
```

---

## Performance Issues

### Slow Response Times

**Symptoms:**
- Bot takes too long to respond
- Users experience delays

**Solutions:**

1. **Optimize knowledge base** - keep it concise
2. **Reduce memory context** - lower contextWindowLength in Simple Memory
3. **Use faster Gemini model** - gemini-2.0-flash is faster than pro
4. **Add caching** for common responses

---

### High Memory Usage

**Symptoms:**
- Server becomes slow
- Out of memory errors

**Solutions:**

```bash
# Monitor memory
pm2 monit

# Add memory limits
pm2 start index.js --name venom-bot --max-memory-restart 500M

# Add swap space
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

---

### Messages Getting Lost

**Symptoms:**
- Some messages are not processed
- Inconsistent behavior

**Solutions:**

1. **Check logs for errors**
   ```bash
   pm2 logs venom-whatsapp-bot --lines 500 | grep -i error
   pm2 logs n8n --lines 500 | grep -i error
   ```

2. **Add retry logic** in n8n workflow

3. **Implement message queue** for high-volume scenarios

---

## Debug Mode

Enable verbose logging for troubleshooting:

```bash
# Venom Bot - edit .env
LOG_LEVEL=debug

# Restart
pm2 restart venom-whatsapp-bot

# View detailed logs
pm2 logs venom-whatsapp-bot --lines 200
```

---

## Getting Help

If you're still stuck:

1. **Check the logs** - most issues are visible in logs
2. **Search existing issues** on GitHub
3. **Create a new issue** with:
   - Error messages (from logs)
   - Your configuration (without sensitive data)
   - Steps to reproduce
   - What you've already tried

---

## Quick Diagnostic Commands

```bash
# System status
pm2 status

# Venom bot health
curl http://localhost:3000/health

# View recent logs
pm2 logs --lines 100

# Check memory usage
free -h

# Check disk space
df -h

# Check running processes
ps aux | grep -E "(node|pm2)"

# Network connectivity
curl -I https://your-n8n-domain.com

# Test webhook
curl -X POST https://your-n8n.com/webhook/whatsapp-incoming \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```
