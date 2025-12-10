/**
 * Venom WhatsApp Bot Server
 * 
 * This server uses Venom-bot to connect to WhatsApp Web and provides
 * REST API endpoints for sending/receiving messages through n8n webhooks.
 * 
 * Features:
 * - WhatsApp Web automation via Venom-bot
 * - REST API for sending messages
 * - Webhook integration with n8n
 * - Bearer token authentication
 * - Session persistence
 * - Error handling and logging
 */

require('dotenv').config();
const venom = require('venom-bot');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');

// ============================================
// CONFIGURATION
// ============================================

const config = {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0',
    n8nWebhookUrl: process.env.N8N_WEBHOOK_URL,
    apiSecretKey: process.env.API_SECRET_KEY,
    botSessionName: process.env.BOT_SESSION_NAME || 'venom-whatsapp-bot',
    businessName: process.env.BUSINESS_NAME || 'Your Business',
    logLevel: process.env.LOG_LEVEL || 'info'
};

// Validate required configuration
if (!config.n8nWebhookUrl) {
    console.error('❌ ERROR: N8N_WEBHOOK_URL is required in .env file');
    process.exit(1);
}

if (!config.apiSecretKey) {
    console.error('❌ ERROR: API_SECRET_KEY is required in .env file');
    process.exit(1);
}

// ============================================
// EXPRESS SERVER SETUP
// ============================================

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    if (config.logLevel === 'debug') {
        console.log(`📨 ${req.method} ${req.path} - ${new Date().toISOString()}`);
    }
    next();
});

// ============================================
// AUTHENTICATION MIDDLEWARE
// ============================================

const authenticateRequest = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.warn('⚠️ Unauthorized request - Missing or invalid Authorization header');
        return res.status(401).json({ 
            error: 'Unauthorized',
            message: 'Bearer token required' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    
    if (token !== config.apiSecretKey) {
        console.warn('⚠️ Unauthorized request - Invalid API key');
        return res.status(401).json({ 
            error: 'Unauthorized',
            message: 'Invalid API key' 
        });
    }
    
    next();
};

// ============================================
// GLOBAL VARIABLES
// ============================================

let whatsappClient = null;
let isClientReady = false;
let connectionRetries = 0;
const MAX_RETRIES = 3;

// ============================================
// VENOM BOT INITIALIZATION
// ============================================

async function initializeWhatsApp() {
    console.log('🚀 Initializing Venom WhatsApp Bot...');
    
    try {
        whatsappClient = await venom.create(
            config.botSessionName,
            // QR Code callback
            (base64Qr, asciiQR, attempts, urlCode) => {
                console.log('\n📱 Scan this QR code with WhatsApp:\n');
                console.log(asciiQR);
                console.log('\nAttempt:', attempts);
            },
            // Status callback
            (statusSession, session) => {
                console.log('📊 Session Status:', statusSession);
                console.log('📝 Session Name:', session);
            },
            // Options
            {
                multidevice: true,
                folderNameToken: 'tokens',
                mkdirFolderToken: './tokens',
                headless: true,
                devtools: false,
                useChrome: true,
                debug: config.logLevel === 'debug',
                logQR: true,
                browserWS: '',
                browserArgs: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu'
                ],
                puppeteerOptions: {
                    headless: true,
                    args: [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-accelerated-2d-canvas',
                        '--no-first-run',
                        '--no-zygote',
                        '--disable-gpu'
                    ]
                },
                disableWelcome: true,
                updatesLog: true,
                autoClose: 60000,
                createPathFileToken: true
            }
        );

        isClientReady = true;
        connectionRetries = 0;
        console.log('✅ WhatsApp client is ready!');
        
        // Set up message listener
        setupMessageListener();
        
        // Set up connection status listener
        setupConnectionListener();
        
    } catch (error) {
        console.error('❌ Error initializing WhatsApp:', error.message);
        
        if (connectionRetries < MAX_RETRIES) {
            connectionRetries++;
            console.log(`🔄 Retrying... (${connectionRetries}/${MAX_RETRIES})`);
            setTimeout(initializeWhatsApp, 5000);
        } else {
            console.error('❌ Max retries reached. Please check your configuration.');
            process.exit(1);
        }
    }
}

// ============================================
// MESSAGE LISTENER
// ============================================

function setupMessageListener() {
    whatsappClient.onMessage(async (message) => {
        // Skip status messages and group messages (optional)
        if (message.isGroupMsg) {
            console.log('📭 Skipping group message');
            return;
        }
        
        // Skip if message is from the bot itself
        if (message.fromMe) {
            return;
        }
        
        console.log(`📥 New message from ${message.from}: ${message.body}`);
        
        // Forward message to n8n webhook
        await forwardToN8N(message);
    });
    
    console.log('👂 Message listener set up successfully');
}

// ============================================
// CONNECTION LISTENER
// ============================================

function setupConnectionListener() {
    whatsappClient.onStateChange((state) => {
        console.log('🔄 Connection state changed:', state);
        
        if (state === 'CONFLICT' || state === 'UNLAUNCHED') {
            whatsappClient.useHere();
        }
        
        if (state === 'UNPAIRED' || state === 'DISCONNECTED') {
            console.warn('⚠️ WhatsApp disconnected. Attempting to reconnect...');
            isClientReady = false;
        }
    });
    
    // Handle stream events
    whatsappClient.onStreamChange((state) => {
        console.log('📡 Stream state:', state);
        isClientReady = state === 'CONNECTED';
    });
}

// ============================================
// FORWARD MESSAGE TO N8N
// ============================================

async function forwardToN8N(message) {
    try {
        const payload = {
            body: {
                from: message.from,
                message: message.body,
                messageType: message.type,
                timestamp: new Date(message.timestamp * 1000).toISOString(),
                businessName: config.businessName,
                // Additional metadata
                senderName: message.sender?.pushname || 'Unknown',
                isForwarded: message.isForwarded || false,
                chatId: message.chatId
            }
        };
        
        console.log(`📤 Forwarding message to n8n: ${config.n8nWebhookUrl}`);
        
        const response = await axios.post(config.n8nWebhookUrl, payload, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiSecretKey}`
            },
            timeout: 30000 // 30 second timeout
        });
        
        console.log('✅ Message forwarded to n8n successfully');
        
        if (config.logLevel === 'debug') {
            console.log('n8n Response:', response.data);
        }
        
    } catch (error) {
        console.error('❌ Error forwarding to n8n:', error.message);
        
        // Send fallback message to user
        await sendFallbackMessage(message.from);
    }
}

// ============================================
// SEND FALLBACK MESSAGE
// ============================================

async function sendFallbackMessage(to) {
    try {
        const fallbackMessage = "Sorry, I'm having trouble processing your request right now. Please try again in a few moments or contact our support team.";
        await whatsappClient.sendText(to, fallbackMessage);
        console.log('📤 Fallback message sent');
    } catch (error) {
        console.error('❌ Error sending fallback message:', error.message);
    }
}

// ============================================
// API ROUTES
// ============================================

// Health check endpoint (no auth required)
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        whatsappConnected: isClientReady,
        timestamp: new Date().toISOString(),
        botSession: config.botSessionName
    });
});

// Send message endpoint (auth required)
app.post('/webhook/send-message', authenticateRequest, async (req, res) => {
    try {
        const { to, message } = req.body;
        
        // Validate input
        if (!to || !message) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Both "to" and "message" fields are required'
            });
        }
        
        // Check if client is ready
        if (!isClientReady || !whatsappClient) {
            return res.status(503).json({
                error: 'Service Unavailable',
                message: 'WhatsApp client is not ready'
            });
        }
        
        // Format phone number if needed
        let formattedTo = to;
        if (!to.includes('@c.us') && !to.includes('@g.us')) {
            // Remove any non-numeric characters
            formattedTo = to.replace(/\D/g, '') + '@c.us';
        }
        
        console.log(`📤 Sending message to ${formattedTo}: ${message.substring(0, 50)}...`);
        
        // Send the message
        const result = await whatsappClient.sendText(formattedTo, message);
        
        console.log('✅ Message sent successfully');
        
        res.json({
            success: true,
            message: 'Message sent successfully',
            timestamp: new Date().toISOString(),
            to: formattedTo,
            messageId: result.id
        });
        
    } catch (error) {
        console.error('❌ Error sending message:', error.message);
        
        res.status(500).json({
            error: 'Internal Server Error',
            message: error.message
        });
    }
});

// Send media endpoint (auth required)
app.post('/webhook/send-media', authenticateRequest, async (req, res) => {
    try {
        const { to, mediaUrl, caption, type } = req.body;
        
        if (!to || !mediaUrl) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Both "to" and "mediaUrl" fields are required'
            });
        }
        
        if (!isClientReady || !whatsappClient) {
            return res.status(503).json({
                error: 'Service Unavailable',
                message: 'WhatsApp client is not ready'
            });
        }
        
        let formattedTo = to;
        if (!to.includes('@c.us') && !to.includes('@g.us')) {
            formattedTo = to.replace(/\D/g, '') + '@c.us';
        }
        
        console.log(`📤 Sending media to ${formattedTo}`);
        
        let result;
        
        switch (type) {
            case 'image':
                result = await whatsappClient.sendImage(formattedTo, mediaUrl, 'image', caption || '');
                break;
            case 'video':
                result = await whatsappClient.sendVideoAsGif(formattedTo, mediaUrl, 'video', caption || '');
                break;
            case 'document':
                result = await whatsappClient.sendFile(formattedTo, mediaUrl, 'document', caption || '');
                break;
            default:
                result = await whatsappClient.sendFile(formattedTo, mediaUrl, 'file', caption || '');
        }
        
        console.log('✅ Media sent successfully');
        
        res.json({
            success: true,
            message: 'Media sent successfully',
            timestamp: new Date().toISOString(),
            to: formattedTo
        });
        
    } catch (error) {
        console.error('❌ Error sending media:', error.message);
        
        res.status(500).json({
            error: 'Internal Server Error',
            message: error.message
        });
    }
});

// Get connection status
app.get('/status', authenticateRequest, (req, res) => {
    res.json({
        connected: isClientReady,
        session: config.botSessionName,
        timestamp: new Date().toISOString()
    });
});

// Logout endpoint (for session reset)
app.post('/logout', authenticateRequest, async (req, res) => {
    try {
        if (whatsappClient) {
            await whatsappClient.logout();
            isClientReady = false;
            console.log('👋 WhatsApp session logged out');
        }
        
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
        
    } catch (error) {
        console.error('❌ Error logging out:', error.message);
        
        res.status(500).json({
            error: 'Internal Server Error',
            message: error.message
        });
    }
});

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: `Route ${req.method} ${req.path} not found`
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('❌ Unhandled error:', err);
    
    res.status(500).json({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred'
    });
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down gracefully...');
    
    if (whatsappClient) {
        try {
            await whatsappClient.close();
            console.log('✅ WhatsApp client closed');
        } catch (error) {
            console.error('❌ Error closing WhatsApp client:', error.message);
        }
    }
    
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n👋 Received SIGTERM, shutting down...');
    
    if (whatsappClient) {
        try {
            await whatsappClient.close();
        } catch (error) {
            console.error('❌ Error closing WhatsApp client:', error.message);
        }
    }
    
    process.exit(0);
});

// ============================================
// START SERVER
// ============================================

app.listen(config.port, config.host, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║           VENOM WHATSAPP BOT SERVER                    ║
╠════════════════════════════════════════════════════════╣
║  🌐 Server running on: http://${config.host}:${config.port}         
║  📡 n8n Webhook: ${config.n8nWebhookUrl ? '✅ Configured' : '❌ Not Set'}
║  🔐 API Key: ${config.apiSecretKey ? '✅ Configured' : '❌ Not Set'}
║  📝 Session: ${config.botSessionName}
╚════════════════════════════════════════════════════════╝
    `);
    
    // Initialize WhatsApp after server starts
    initializeWhatsApp();
});

module.exports = app;
