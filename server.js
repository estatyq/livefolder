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
const PORT = env.PORT || process.env.PORT || 3000;
const WWW_DIR = path.join(__dirname, 'www');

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

    // 1. Handle API requests
    if (req.method === 'POST' && req.url === '/api/ai') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const prompt = data.prompt;
                const model = data.model || 'gemini-3.5-flash';
                const useSearch = data.useSearch || false;

                if (!GEMINI_API_KEY) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'GEMINI_API_KEY is not configured on the server. Please check .env file.' }));
                    return;
                }

                // Call Google Gemini API
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
                
                const requestBody = {
                    contents: [{
                        parts: [{ text: prompt }]
                    }]
                };
                if (useSearch) {
                    requestBody.tools = [{ google_search: {} }];
                }

                const postData = JSON.stringify(requestBody);

                const apiReq = https.request(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(postData)
                    }
                }, (apiRes) => {
                    let responseData = '';
                    apiRes.on('data', chunk => { responseData += chunk; });
                    apiRes.on('end', () => {
                        try {
                            const parsed = JSON.parse(responseData);
                            let text = '';
                            if (parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts && parsed.candidates[0].content.parts[0]) {
                                text = parsed.candidates[0].content.parts[0].text;
                            } else if (parsed.error) {
                                res.writeHead(apiRes.statusCode, { 'Content-Type': 'application/json' });
                                res.end(JSON.stringify({ error: parsed.error.message || 'AI service error' }));
                                return;
                            } else {
                                text = 'Error: Unexpected response format from AI service.';
                            }
                            res.writeHead(200, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ text }));
                        } catch (e) {
                            res.writeHead(500, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({ error: 'Failed to parse AI response.', raw: responseData }));
                        }
                    });
                });

                apiReq.on('error', (err) => {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Failed to contact AI service.', details: err.message }));
                });

                apiReq.write(postData);
                apiReq.end();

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
    console.log(`GEMINI_API_KEY status: ${GEMINI_API_KEY ? 'CONFIGURED (Loaded successfully)' : 'MISSING (Add to .env file)'}`);
    console.log(`========================================`);
});
