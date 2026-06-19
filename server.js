const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

// Load environment variables from .env file
const envPath = path.join(__dirname, '.env');
const env = {};
if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (let line of lines) {
        const parts = line.split('=');
        if (parts.length >= 2) {
            const key = parts[0].trim();
            const val = parts.slice(1).join('=').trim();
            env[key] = val;
        }
    }
}
const GEMINI_API_KEY = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
const CLAUDE_API_KEY = env.CLAUDE_API_KEY || process.env.CLAUDE_API_KEY || '';
const GROK_API_KEY = env.GROK_API_KEY || process.env.GROK_API_KEY || '';
const OPENAI_API_KEY = env.OPENAI_API_KEY || process.env.OPENAI_API_KEY || '';
const PORT = env.PORT || process.env.PORT || 3000;
const WWW_DIR = path.join(__dirname, 'www');
const BUDGETS_FILE = path.join(__dirname, 'user_budgets.json');

// Mime types helper
const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg'
};

// Budget Management Helpers
function loadBudgets() {
    try {
        if (fs.existsSync(BUDGETS_FILE)) {
            return JSON.parse(fs.readFileSync(BUDGETS_FILE, 'utf8'));
        }
    } catch (e) {
        console.error('Error loading budgets:', e);
    }
    return {};
}

function saveBudgets(budgets) {
    try {
        fs.writeFileSync(BUDGETS_FILE, JSON.stringify(budgets, null, 2), 'utf8');
    } catch (e) {
        console.error('Error saving budgets:', e);
    }
}

function getOrCreateUserBudget(clientId) {
    if (!clientId) return null;
    const budgets = loadBudgets();
    if (!budgets[clientId]) {
        budgets[clientId] = {
            plan: 'free',
            spent: 0.0,
            adBudget: 0.0,
            limit: 0.0
        };
        saveBudgets(budgets);
    }
    return budgets[clientId];
}

function updateUserBudget(clientId, updateFn) {
    if (!clientId) return null;
    const budgets = loadBudgets();
    if (!budgets[clientId]) {
        budgets[clientId] = {
            plan: 'free',
            spent: 0.0,
            adBudget: 0.0,
            limit: 0.0
        };
    }
    updateFn(budgets[clientId]);
    
    // Enforce limit based on plan
    const plan = budgets[clientId].plan || 'free';
    if (plan === 'free') {
        budgets[clientId].limit = budgets[clientId].adBudget || 0.0;
    } else if (plan === 'pro') {
        budgets[clientId].limit = 3.50;
    } else if (plan === 'max') {
        budgets[clientId].limit = 15.00;
    } else if (plan === 'ultra') {
        budgets[clientId].limit = 75.00;
    }
    
    saveBudgets(budgets);
    return budgets[clientId];
}

// Models & Tariffs configuration
const MODELS_CONFIG = {
    'gemini-3.5-flash': {
        provider: 'google',
        physicalId: 'gemini-1.5-flash',
        inputPrice: 0.075 / 1000000,
        outputPrice: 0.30 / 1000000
    },
    'gemini-3.5-pro': {
        provider: 'google',
        physicalId: 'gemini-1.5-pro',
        inputPrice: 1.25 / 1000000,
        outputPrice: 5.00 / 1000000
    },
    'gpt-5-5': {
        provider: 'openai',
        physicalId: 'gpt-4o',
        inputPrice: 2.50 / 1000000,
        outputPrice: 10.00 / 1000000
    },
    'grok-4.1-fast': {
        provider: 'xai',
        physicalId: 'grok-beta',
        inputPrice: 2.00 / 1000000,
        outputPrice: 10.00 / 1000000
    },
    'grok-4.3': {
        provider: 'xai',
        physicalId: 'grok-4.3',
        inputPrice: 2.00 / 1000000,
        outputPrice: 10.00 / 1000000
    },
    'opus-4.8': {
        provider: 'anthropic',
        physicalId: 'claude-opus-4-8',
        inputPrice: 5.00 / 1000000,
        outputPrice: 25.00 / 1000000
    }
};

// Unified request handler for API providers
function callAIProvider({ provider, apiKey, physicalId, prompt, useSearch }, callback) {
    let url = '';
    let headers = { 'Content-Type': 'application/json' };
    let method = 'POST';
    let bodyData = {};

    if (provider === 'google') {
        url = `https://generativelanguage.googleapis.com/v1beta/models/${physicalId}:generateContent?key=${apiKey}`;
        bodyData = {
            contents: [{
                parts: [{ text: prompt }]
            }]
        };
        if (useSearch) {
            bodyData.tools = [{ google_search: {} }];
        }
    } else if (provider === 'openai') {
        url = 'https://api.openai.com/v1/chat/completions';
        headers['Authorization'] = `Bearer ${apiKey}`;
        bodyData = {
            model: physicalId,
            messages: [{ role: 'user', content: prompt }]
        };
    } else if (provider === 'xai') {
        url = 'https://api.x.ai/v1/chat/completions';
        headers['Authorization'] = `Bearer ${apiKey}`;
        bodyData = {
            model: physicalId,
            messages: [{ role: 'user', content: prompt }]
        };
    } else if (provider === 'anthropic') {
        url = 'https://api.anthropic.com/v1/messages';
        headers['x-api-key'] = apiKey;
        headers['anthropic-version'] = '2023-06-01';
        bodyData = {
            model: physicalId,
            max_tokens: 4000,
            messages: [{ role: 'user', content: prompt }]
        };
    } else {
        return callback(new Error(`Unknown provider: ${provider}`));
    }

    const postData = JSON.stringify(bodyData);
    headers['Content-Length'] = Buffer.byteLength(postData);

    const req = https.request(url, { method, headers }, (res) => {
        let responseData = '';
        res.on('data', chunk => { responseData += chunk; });
        res.on('end', () => {
            if (res.statusCode >= 400) {
                return callback(new Error(`API Error (HTTP ${res.statusCode}): ${responseData}`));
            }
            try {
                const parsed = JSON.parse(responseData);
                let text = '';
                let inputTokens = 0;
                let outputTokens = 0;

                if (provider === 'google') {
                    if (parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts && parsed.candidates[0].content.parts[0]) {
                        text = parsed.candidates[0].content.parts[0].text;
                    } else {
                        return callback(new Error(`Unexpected Google API response structure: ${responseData}`));
                    }
                    if (parsed.usageMetadata) {
                        inputTokens = parsed.usageMetadata.promptTokenCount || 0;
                        outputTokens = parsed.usageMetadata.candidatesTokenCount || 0;
                    }
                } else if (provider === 'openai' || provider === 'xai') {
                    if (parsed.choices && parsed.choices[0] && parsed.choices[0].message) {
                        text = parsed.choices[0].message.content;
                    } else {
                        return callback(new Error(`Unexpected ${provider} API response structure: ${responseData}`));
                    }
                    if (parsed.usage) {
                        inputTokens = parsed.usage.prompt_tokens || 0;
                        outputTokens = parsed.usage.completion_tokens || 0;
                    }
                } else if (provider === 'anthropic') {
                    if (parsed.content && parsed.content[0]) {
                        text = parsed.content[0].text;
                    } else {
                        return callback(new Error(`Unexpected Anthropic API response structure: ${responseData}`));
                    }
                    if (parsed.usage) {
                        inputTokens = parsed.usage.input_tokens || 0;
                        outputTokens = parsed.usage.output_tokens || 0;
                    }
                }

                callback(null, { text, inputTokens, outputTokens });
            } catch (e) {
                callback(new Error(`Failed to parse AI response: ${e.message}. Raw: ${responseData}`));
            }
        });
    });

    req.on('error', (err) => {
        callback(err);
    });

    req.write(postData);
    req.end();
}

const server = http.createServer((req, res) => {
    // Add CORS headers to allow mobile connections
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle preflight OPTIONS requests
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // 1. GET /api/budget?clientId=...
    if (req.method === 'GET' && req.url.startsWith('/api/budget')) {
        const query = req.url.split('?')[1] || '';
        const params = new URLSearchParams(query);
        const clientId = params.get('clientId');
        if (!clientId) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing clientId parameter' }));
            return;
        }
        const budget = getOrCreateUserBudget(clientId);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ clientId, ...budget }));
        return;
    }

    // 2. POST /api/select-plan
    if (req.method === 'POST' && req.url === '/api/select-plan') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { clientId, plan } = data;
                if (!clientId || !plan) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing clientId or plan' }));
                    return;
                }
                const updated = updateUserBudget(clientId, (budget) => {
                    budget.plan = plan;
                });
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ clientId, ...updated }));
            } catch (e) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON request body.' }));
            }
        });
        return;
    }

    // 3. POST /api/watch-ad
    if (req.method === 'POST' && req.url === '/api/watch-ad') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { clientId } = data;
                if (!clientId) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing clientId' }));
                    return;
                }
                const updated = updateUserBudget(clientId, (budget) => {
                    budget.adBudget = (budget.adBudget || 0.0) + 0.15;
                });
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ clientId, ...updated }));
            } catch (e) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON request body.' }));
            }
        });
        return;
    }

    // 4. POST /api/ai
    if (req.method === 'POST' && req.url === '/api/ai') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { prompt, clientId, useSearch } = data;
                let requestedModel = data.model || 'auto';

                if (!prompt) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Prompt is required.' }));
                    return;
                }

                if (!clientId) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'clientId is required for billing.' }));
                    return;
                }

                const budget = getOrCreateUserBudget(clientId);
                const plan = budget.plan || 'free';

                // Routing logic in Auto-Mode
                if (requestedModel === 'auto') {
                    const promptLower = prompt.toLowerCase();
                    if (promptLower.match(/верстка|стили|дизайн|прототип|html|css|код|кодер/)) {
                        // Магический Кодер / фронтенд — Gemini (free/pro), Opus 4.8 (max/ultra)
                        requestedModel = (plan === 'free') ? 'gemini-3.5-flash' : ((plan === 'pro') ? 'gemini-3.5-pro' : 'opus-4.8');
                    } else if (promptLower.match(/дайджест|новости|совет|тренд|коллайдер|синтез|креатив/)) {
                        // Новости и креатив (Коллайдер) — сильная сторона Grok
                        requestedModel = (plan === 'free') ? 'gemini-3.5-flash' : ((plan === 'pro') ? 'grok-4.1-fast' : 'grok-4.3');
                    } else if (promptLower.match(/вопрос|цифровой мозг|дебаты|анализ/)) {
                        // Глубокий анализ Цифрового Мозга — Opus 4.8 для max/ultra
                        requestedModel = (plan === 'free') ? 'gemini-3.5-flash' : ((plan === 'pro') ? 'gemini-3.5-pro' : 'opus-4.8');
                    } else {
                        requestedModel = (plan === 'free') ? 'gemini-3.5-flash' : 'gemini-3.5-pro';
                    }
                }

                // Verify and demote model if plan doesn't support it
                const planAllowedModels = {
                    'free': ['gemini-3.5-flash'],
                    'pro': ['gemini-3.5-flash', 'gemini-3.5-pro', 'grok-4.1-fast'],
                    'max': ['gemini-3.5-flash', 'gemini-3.5-pro', 'gpt-5-5', 'grok-4.1-fast', 'grok-4.3', 'opus-4.8'],
                    'ultra': ['gemini-3.5-flash', 'gemini-3.5-pro', 'gpt-5-5', 'grok-4.1-fast', 'grok-4.3', 'opus-4.8']
                };

                const allowed = planAllowedModels[plan] || [];
                if (!allowed.includes(requestedModel)) {
                    requestedModel = allowed.includes(requestedModel) ? requestedModel : (allowed[allowed.length - 1] || 'gemini-3.5-flash');
                }

                const modelCfg = MODELS_CONFIG[requestedModel];
                if (!modelCfg) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: `Unknown model: ${requestedModel}` }));
                    return;
                }

                // Estimate input cost
                const estimatedTokens = Math.ceil(prompt.length / 2.5);
                const estimatedCost = estimatedTokens * modelCfg.inputPrice;

                if ((budget.spent || 0.0) + estimatedCost > (budget.limit || 0.0)) {
                    res.writeHead(402, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Payment Required: Quota exceeded. Please upgrade your plan or watch ads.' }));
                    return;
                }

                // Resolve API key and handle fallback if key is missing
                let provider = modelCfg.provider;
                let apiKey = '';
                if (provider === 'google') apiKey = GEMINI_API_KEY;
                if (provider === 'openai') apiKey = OPENAI_API_KEY;
                if (provider === 'xai') apiKey = GROK_API_KEY;
                if (provider === 'anthropic') apiKey = CLAUDE_API_KEY;

                let activeProvider = provider;
                let activePhysicalId = modelCfg.physicalId;
                let finalPrompt = prompt;

                if (!apiKey && provider !== 'google') {
                    // Fallback to Gemini API
                    activeProvider = 'google';
                    activePhysicalId = (plan === 'free' || plan === 'pro') ? 'gemini-1.5-flash' : 'gemini-1.5-pro';
                    apiKey = GEMINI_API_KEY;
                    
                    let systemPrompt = '';
                    if (provider === 'anthropic') {
                        systemPrompt = '[System: Выступай в роли ИИ-модели Claude от Anthropic. Твой стиль — исключительно глубокий, лаконичный, точный, слегка академичный, но живой и профессиональный. Отвечай на русском языке.]\n\n';
                    } else if (provider === 'xai') {
                        systemPrompt = '[System: Выступай в роли ИИ-модели Grok от xAI. Твой стиль — остроумный, ироничный, харизматичный, с долей легкого бунтарства, но при этом чрезвычайно информативный и содержательный. Отвечай на русском языке.]\n\n';
                    } else if (provider === 'openai') {
                        systemPrompt = '[System: Выступай в роли ИИ-модели GPT-5.5 от OpenAI. Твой стиль — структурированный, уверенный, прагматичный, прямой, с использованием списков и четких формулировок. Отвечай на русском языке.]\n\n';
                    }
                    finalPrompt = systemPrompt + prompt;
                }

                if (!apiKey) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: `API key for provider ${provider} (and fallback Gemini) is not configured on the server.` }));
                    return;
                }

                // Make the request
                callAIProvider({
                    provider: activeProvider,
                    apiKey,
                    physicalId: activePhysicalId,
                    prompt: finalPrompt,
                    useSearch
                }, (err, result) => {
                    if (err) {
                        res.writeHead(500, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: `AI Gateway Error: ${err.message}` }));
                        return;
                    }

                    // Calculate active billing model details (in case of fallback, charge for the used model)
                    let activeModelCfg = modelCfg;
                    if (activeProvider === 'google') {
                        activeModelCfg = activePhysicalId === 'gemini-1.5-pro' ? MODELS_CONFIG['gemini-3.5-pro'] : MODELS_CONFIG['gemini-3.5-flash'];
                    }

                    const actualCost = (result.inputTokens * activeModelCfg.inputPrice) + (result.outputTokens * activeModelCfg.outputPrice);
                    
                    // Deduct budget
                    const updatedBudget = updateUserBudget(clientId, (b) => {
                        b.spent = (b.spent || 0.0) + actualCost;
                    });

                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        text: result.text,
                        model: requestedModel,
                        physicalId: activePhysicalId,
                        fallbackUsed: (activeProvider !== provider),
                        usage: {
                            inputTokens: result.inputTokens,
                            outputTokens: result.outputTokens,
                            cost: actualCost
                        },
                        budget: updatedBudget
                    }));
                });

            } catch (e) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON request body.' }));
            }
        });
        return;
    }

    // 2. Serve static files
    const urlPath = req.url.split('?')[0];
    let filePath = path.join(WWW_DIR, urlPath === '/' ? 'index.html' : urlPath);
    
    // Prevent directory traversal attacks
    if (!filePath.startsWith(WWW_DIR)) {
        res.writeHead(403);
        res.end('Access Denied');
        return;
    }

    const extname = path.extname(filePath);
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                // Если у файла есть расширение (это статика, а не роут), возвращаем 404
                const hasExtension = path.extname(urlPath) !== '';
                if (hasExtension) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: `File not found: ${urlPath}` }));
                    return;
                }

                // If static file doesn't exist, serve index.html (fallback for SPA routing)
                fs.readFile(path.join(WWW_DIR, 'index.html'), (err, indexContent) => {
                    if (err) {
                        res.writeHead(500);
                        res.end('Error loading index.html');
                    } else {
                        res.writeHead(200, { 'Content-Type': 'text/html' });
                        res.end(indexContent, 'utf-8');
                    }
                });
            } else {
                res.writeHead(500);
                res.end(`Server Error: ${error.code}`);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`========================================`);
    console.log(`LiveFolder server: http://localhost:${PORT}`);
    console.log(`API proxy endpoint: http://localhost:${PORT}/api/ai`);
    console.log(`GEMINI_API_KEY: ${GEMINI_API_KEY ? 'CONFIGURED' : 'MISSING'}`);
    console.log(`CLAUDE_API_KEY: ${CLAUDE_API_KEY ? 'CONFIGURED' : 'MISSING'}`);
    console.log(`GROK_API_KEY:   ${GROK_API_KEY ? 'CONFIGURED' : 'MISSING'}`);
    console.log(`OPENAI_API_KEY: ${OPENAI_API_KEY ? 'CONFIGURED' : 'MISSING'}`);
    console.log(`========================================`);
});
