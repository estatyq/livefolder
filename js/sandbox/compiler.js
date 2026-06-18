// Логика компилятора прототипов и песочницы

        // ВКЛАДКА: МАГИЧЕСКИЙ КОДЕР
        function updateSandboxSelector() {
            const select = document.getElementById('sandbox-select');
            select.innerHTML = "";

            const projects = ideas.filter(i => i.category === 'Проект' || i.category === 'Идея' || i.category === 'Проекты' || i.category === 'Идеи');
            
            if (projects.length === 0) {
                const opt = document.createElement('option');
                opt.text = "Сначала добавьте Идею или Проект в Архив";
                select.appendChild(opt);
                return;
            }

            projects.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.id;
                opt.text = `[${p.category}] ${p.text.substring(0, 40)}...`;
                select.appendChild(opt);
            });
        }

        function compileIdea() {
            const select = document.getElementById('sandbox-select');
            const id = select.value;
            const idea = ideas.find(i => i.id === id);
            
            if (!idea || id.startsWith("Сначала")) return;

            const terminal = document.getElementById('terminal');
            terminal.innerHTML = "";
            
            document.getElementById('sandbox-empty').style.display = "none";
            document.getElementById('sandbox-iframe').style.display = "none";
            
            addTerminalLine("[SYSTEM] Initializing Sandbox compilation environment...", "system");
            
            setTimeout(() => addTerminalLine(`[SYSTEM] Reading source prompt: "${idea.text}"`, "info"), 500);
            setTimeout(() => addTerminalLine(`[AI] Analyzing requirements (HTML5, Vanilla CSS, JS)`, "info"), 1000);
            setTimeout(() => addTerminalLine(`[AI] Generating layout structural nodes...`, "info"), 1500);
            setTimeout(() => addTerminalLine(`[AI] Bundling reactive script components...`, "info"), 2000);
            setTimeout(() => addTerminalLine(`[SYSTEM] Code compilation successful. Mount in iframe container.`, "system"), 2500);
            
            setTimeout(async () => {
                const iframe = document.getElementById('sandbox-iframe');
                let codeToInject = "";

                if (geminiApiKey) {
                    addTerminalLine("[AI] Calling Gemini to generate custom live code... (Wait ~3s)", "info");
                    try {
                        const prompt = `Изучи справочные материалы и стандарты нашей базы знаний (дизайна и технологий):\n${referencesContext || defaultReferences}\n\nА теперь выполни задачу:\nНапиши готовый код для ОДНОГО автономного HTML-файла, который реализует интерактивный мини-прототип для идеи: "${idea.text}".
Используй красивый современный CSS (желательно темную тему, неоновые свечения, аккуратные шрифты), плавные анимации и интерактивный Javascript (чтобы пользователь мог кликать, запускать что-то или вводить данные).
Все стили и скрипты должны быть ВНУТРИ одного HTML-файла. Не используй внешние CSS/JS фреймворки (кроме Google Fonts).
Верни ТОЛЬКО чистый исходный код HTML, БЕЗ каких-либо пояснений и БЕЗ разметки markdown (типа \`\`\`html). Начни сразу с <!DOCTYPE html>.`;
                        
                        codeToInject = await callGeminiAPI(prompt);
                        
                        // Чистим от разметки markdown, если модель все же добавила её
                        codeToInject = codeToInject.replace(/```html/g, '').replace(/```/g, '').trim();
                        addTerminalLine("[SYSTEM] Live custom code received from Gemini!", "system");
                    } catch(e) {
                        console.error(e);
                        addTerminalLine("[ERROR] Gemini API Error. Loading pre-made offline mockup.", "error");
                        codeToInject = getLocalMockupCode(idea);
                    }
                } else {
                    addTerminalLine("[SYSTEM] No API key. Loading interactive offline mockup.", "system");
                    codeToInject = getLocalMockupCode(idea);
                }

                iframe.srcdoc = codeToInject;
                iframe.style.display = "block";
                document.getElementById('browser-address').innerText = `sandbox://ideas-lab/${idea.id}/preview.html`;
                addTerminalLine("[SYSTEM] Iframe rendered. Live sandbox ready!", "system");
            }, 2600);
        }

        function addTerminalLine(text, type = "") {
            const terminal = document.getElementById('terminal');
            const line = document.createElement('div');
            line.className = `terminal-line ${type}`;
            line.innerText = text;
            terminal.appendChild(line);
            terminal.scrollTop = terminal.scrollHeight;
        }

        function getLocalMockupCode(idea) {
            // Если есть специальный шаблон или автоопределение по ключевым словам
            const text = idea.text.toLowerCase();
            let templateName = idea.codeTemplate || "";

            if (!templateName) {
                if (text.includes("одежды") || text.includes("стилист")) {
                    templateName = "stylist";
                } else if (text.includes("шеринг") || text.includes("инструмент") || text.includes("сосед")) {
                    templateName = "sharing";
                } else if (text.includes("расход") || text.includes("чек") || text.includes("мамы")) {
                    templateName = "mom-tracker";
                }
            }

            if (templateName && builtinWidgets[templateName]) {
                return builtinWidgets[templateName];
            }
            
            // Базовый генератор зарисовок/холста для остальных
            return `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body {
                            background: #0f172a;
                            color: #f8fafc;
                            font-family: system-ui, sans-serif;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            justify-content: center;
                            height: 100vh;
                            margin: 0;
                        }
                        .canvas-container {
                            border: 2px dashed rgba(255, 255, 255, 0.1);
                            border-radius: 16px;
                            padding: 1.5rem;
                            background: #1e293b;
                            text-align: center;
                            box-shadow: 0 10px 25px rgba(0,0,0,0.3);
                            max-width: 90%;
                        }
                        canvas {
                            background: #0b0f19;
                            border-radius: 8px;
                            cursor: crosshair;
                            margin-top: 1rem;
                        }
                        .btn {
                            padding: 0.5rem 1.5rem;
                            background: #8b5cf6;
                            border: none;
                            color: white;
                            font-weight: bold;
                            border-radius: 6px;
                            cursor: pointer;
                        }
                        .btn:hover { background: #7c3aed; }
                    </style>
                </head>
                <body>
                    <div class="canvas-container">
                        <h3>🎨 Холст для зарисовок проекта</h3>
                        <p style="font-size:0.8rem; color:#94a3b8;">Идея: "${idea.text.substring(0, 60)}..."</p>
                        <button class="btn" onclick="clearCanvas()">Очистить холст</button>
                        <br>
                        <canvas id="paintCanvas" width="400" height="250"></canvas>
                    </div>

                    <script>
                        const canvas = document.getElementById('paintCanvas');
                        const ctx = canvas.getContext('2d');
                        let painting = false;

                        canvas.addEventListener('mousedown', startPosition);
                        canvas.addEventListener('mouseup', finishedPosition);
                        canvas.addEventListener('mousemove', draw);

                        function startPosition(e) {
                            painting = true;
                            draw(e);
                        }
                        function finishedPosition() {
                            painting = false;
                            ctx.beginPath();
                        }
                        function draw(e) {
                            if (!painting) return;
                            ctx.lineWidth = 3;
                            ctx.lineCap = 'round';
                            ctx.strokeStyle = '#10b981';

                            const rect = canvas.getBoundingClientRect();
                            ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                            ctx.stroke();
                            ctx.beginPath();
                            ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
                        }
                        function clearCanvas() {
                            ctx.clearRect(0, 0, canvas.width, canvas.height);
                        }
                    <\/script>
                </body>
                </html>
            `;
        }

        // РАБОТА С GEMINI API