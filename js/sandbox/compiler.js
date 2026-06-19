// Логика компилятора прототипов и песочницы LiveFolder
let currentSandboxProjectId = null;
let activeFile = 'README.md';
let currentPlanningStep = 1;

// Шаблоны файлов проекта по умолчанию
function getDefaultProjectFiles(ideaText) {
    return {
        'index.html': `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Прототип</title>
    <link rel="stylesheet" href="style.css">
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
</head>
<body>
    <div class="app-card">
        <h1>💡 Новая концепция</h1>
        <p style="font-size:0.8rem; color:#a78bfa;">Идея: "${ideaText.substring(0, 60)}..."</p>
        <p>Добро пожаловать в интерактивный макет вашего проекта!</p>
        
        <div class="clicker-section">
            <button id="action-btn" class="btn">Нажми меня 🚀</button>
            <div id="status-text" class="status">Ожидание нажатия...</div>
        </div>
    </div>
    <script src="app.js"></script>
</body>
</html>`,
        'style.css': `body {
    background: #0b0f19;
    color: #f8fafc;
    font-family: 'Inter', sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    margin: 0;
    overflow: hidden;
}
.app-card {
    background: rgba(17, 24, 39, 0.65);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    padding: 2rem;
    text-align: center;
    backdrop-filter: blur(16px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    max-width: 350px;
    width: 90%;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.app-card:hover {
    transform: translateY(-2px);
    border-color: rgba(139, 92, 246, 0.3);
    box-shadow: 0 15px 35px rgba(139, 92, 246, 0.15);
}
h1 {
    font-family: 'Outfit', sans-serif;
    font-size: 1.5rem;
    margin-top: 0;
    margin-bottom: 0.5rem;
    color: #10b981;
}
p {
    font-size: 0.85rem;
    color: #94a3b8;
    margin-bottom: 1.5rem;
    line-height: 1.5;
}
.btn {
    padding: 0.75rem 1.5rem;
    background: linear-gradient(135deg, #8b5cf6, #6d28d9);
    border: none;
    color: white;
    font-weight: bold;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
    width: 100%;
}
.btn:hover {
    transform: scale(1.02);
    box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
}
.status {
    margin-top: 1rem;
    font-size: 0.75rem;
    color: #f59e0b;
    font-family: monospace;
}`,
        'app.js': `// Логика кнопки прототипа
document.getElementById('action-btn').addEventListener('click', () => {
    const status = document.getElementById('status-text');
    status.innerText = "Системы запущены локально! 🟢";
    status.style.color = "#10b981";
    
    // Эффект вибрации кнопки
    const btn = document.getElementById('action-btn');
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => { btn.style.transform = 'scale(1)'; }, 100);
});`,
        'README.md': `# Интерактивный макет проекта

Этот проект сгенерирован автоматически из вашей мысли:
> "${ideaText}"

## Содержимое проекта:
1. \`index.html\` — HTML5-структура
2. \`style.css\` — Стилизация (Glassmorphism & Neon)
3. \`app.js\` — Логика интерактивности

Вы можете редактировать код файлов в IDE, нажимать "Сохранить и запустить" для проверки превью, или использовать подсказки ИИ для правок.`
    };
}

// 1. Инициализация селектора проектов
function updateSandboxSelector() {
    const select = document.getElementById('sandbox-select');
    if (!select) return;
    
    select.innerHTML = "";

    const projects = ideas.filter(i => 
        i.category === 'Проект' || i.category === 'Идея' || i.category === 'Проекты' || i.category === 'Идеи'
    );
    
    if (projects.length === 0) {
        const opt = document.createElement('option');
        opt.text = "Сначала создайте проект/идею в архиве";
        select.appendChild(opt);
        return;
    }

    projects.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.text = `[${p.category}] ${p.text.substring(0, 40)}...`;
        select.appendChild(opt);
    });

    // Установим текущий проект
    if (!currentSandboxProjectId && projects.length > 0) {
        currentSandboxProjectId = projects[0].id;
        loadProjectFiles();
    }
}

// Переключение проекта из селектора
function onSandboxProjectChange() {
    const select = document.getElementById('sandbox-select');
    if (select) {
        currentSandboxProjectId = select.value;
        loadProjectFiles();
    }
}

// Загрузка файлов выбранного проекта
function loadProjectFiles() {
    if (!currentSandboxProjectId) return;
    
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea) return;

    // Инициализация файлов если их нет
    if (!idea.projectFiles) {
        idea.projectFiles = getDefaultProjectFiles(idea.text);
    }
    
    // Инициализация данных планирования если их нет
    if (!idea.planningData) {
        idea.planningData = {
            step1: idea.text,
            step2: '',
            step3: '',
            step4: '',
            step5: ''
        };
    }

    // Рендер файлов
    renderFileList();
    selectFile(activeFile);
    updatePlanningStepperUI();
    
    // Очистим превью и логи
    document.getElementById('sandbox-empty').style.display = 'flex';
    document.getElementById('sandbox-iframe').style.display = 'none';
    const term = document.getElementById('terminal');
    if (term) term.innerHTML = `<div class="terminal-line system">[SYSTEM] Загружен проект: "${idea.text.substring(0, 30)}..."</div>`;
}

// Переключение режимов: Чат / Планирование
function switchSandboxMode(mode) {
    try { SoundSynth.playClick(); } catch(e) {}
    
    const btnChat = document.getElementById('sandbox-mode-chat');
    const btnPlan = document.getElementById('sandbox-mode-plan');
    const panelChat = document.getElementById('sandbox-chat-panel');
    const panelPlan = document.getElementById('sandbox-plan-panel');
    
    if (mode === 'chat') {
        if (btnChat) btnChat.classList.add('active');
        if (btnPlan) btnPlan.classList.remove('active');
        if (panelChat) panelChat.style.display = 'flex';
        if (panelPlan) panelPlan.style.display = 'none';
    } else {
        if (btnChat) btnChat.classList.remove('active');
        if (btnPlan) btnPlan.classList.add('active');
        if (panelChat) panelChat.style.display = 'none';
        if (panelPlan) panelPlan.style.display = 'flex';
        updatePlanningStepperUI();
    }
}

// Переключение мобильных вкладок: Чат-План / Редактор / Превью
function switchSandboxMobileTab(mode) {
    try { SoundSynth.playClick(); } catch(e) {}
    
    const btnChat = document.getElementById('sb-nav-chat');
    const btnEditor = document.getElementById('sb-nav-editor');
    const btnPreview = document.getElementById('sb-nav-preview');
    if (btnChat) btnChat.classList.remove('active');
    if (btnEditor) btnEditor.classList.remove('active');
    if (btnPreview) btnPreview.classList.remove('active');
    
    const activeBtn = document.getElementById(`sb-nav-${mode}`);
    if (activeBtn) activeBtn.classList.add('active');
    
    const sidebar = document.querySelector('.sandbox-sidebar');
    const ide = document.getElementById('sandbox-ide-panel');
    const preview = document.querySelector('.sandbox-preview-container');
    
    if (sidebar && ide && preview) {
        sidebar.classList.remove('mobile-visible');
        ide.classList.remove('mobile-visible');
        preview.classList.remove('mobile-visible');
        
        if (mode === 'chat') {
            sidebar.classList.add('mobile-visible');
        } else if (mode === 'editor') {
            ide.classList.add('mobile-visible');
        } else if (mode === 'preview') {
            preview.classList.add('mobile-visible');
        }
    }
}

// 2. РЕНДЕР FILE EXPLORER И РАБОТА С ФАЙЛАМИ
function renderFileList() {
    const list = document.getElementById('ide-file-list');
    if (!list) return;
    list.innerHTML = "";
    
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;
    
    Object.keys(idea.projectFiles).forEach(filename => {
        const item = document.createElement('div');
        item.className = `ide-file-item ${filename === activeFile ? 'active' : ''}`;
        item.onclick = () => selectFile(filename);
        
        let icon = "📄";
        if (filename.endsWith('.html')) icon = "🌐";
        else if (filename.endsWith('.css')) icon = "🎨";
        else if (filename.endsWith('.js')) icon = "⚡";
        else if (filename === 'README.md') icon = "📝";
        
        item.innerHTML = `<span>${icon} ${filename}</span>`;
        
        // Кнопка удаления файла (кроме базовых)
        const defaults = ['index.html', 'style.css', 'app.js', 'README.md'];
        if (!defaults.includes(filename)) {
            const delBtn = document.createElement('button');
            delBtn.className = "delete-file-btn";
            delBtn.innerText = "✕";
            delBtn.onclick = (e) => {
                e.stopPropagation();
                deleteProjectFile(filename);
            };
            item.appendChild(delBtn);
        }
        
        list.appendChild(item);
    });
}

function selectFile(filename) {
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;
    
    activeFile = filename;
    
    // Обновим активный класс в проводнике
    document.querySelectorAll('.ide-file-item').forEach(item => {
        if (item.innerText.includes(filename)) item.classList.add('active');
        else item.classList.remove('active');
    });
    
    // Обновим вкладку и контент
    const title = document.getElementById('ide-active-file-title');
    const textarea = document.getElementById('ide-code-textarea');
    
    if (title) title.innerText = filename;
    if (textarea) {
        textarea.value = idea.projectFiles[filename] || "";
        // Подсветим синтаксис цветом (просто цвет шрифта в зависимости от типа)
        if (filename.endsWith('.html')) textarea.style.color = '#38bdf8'; // Голубой
        else if (filename.endsWith('.css')) textarea.style.color = '#f472b6'; // Розовый
        else if (filename.endsWith('.js')) textarea.style.color = '#fbbf24'; // Желтый
        else textarea.style.color = '#34d399'; // Зеленый для md/json
    }
}

// Добавление нового файла
function addNewProjectFile() {
    try { SoundSynth.playClick(); } catch(e) {}
    const name = prompt("Введите имя файла (например, config.json или helpers.js):");
    if (!name) return;
    
    const cleanName = name.trim().replace(/[^a-zA-Z0-9\._-]/g, '');
    if (!cleanName) return;

    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;
    
    if (idea.projectFiles[cleanName]) {
        showToast("Файл с таким именем уже существует!");
        return;
    }
    
    idea.projectFiles[cleanName] = `// Файл ${cleanName}\n`;
    saveToFilesystem();
    
    renderFileList();
    selectFile(cleanName);
    showToast(`Файл ${cleanName} создан!`);
}

// Удаление файла
function deleteProjectFile(filename) {
    try { SoundSynth.playClick(); } catch(e) {}
    if (!confirm(`Вы уверены, что хотите удалить файл ${filename}?`)) return;
    
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;
    
    delete idea.projectFiles[filename];
    saveToFilesystem();
    
    if (activeFile === filename) activeFile = 'index.html';
    
    renderFileList();
    selectFile(activeFile);
    showToast("Файл удален.");
}

// Редактирование кода
function onCodeEditorInput() {
    const textarea = document.getElementById('ide-code-textarea');
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (textarea && idea && idea.projectFiles) {
        idea.projectFiles[activeFile] = textarea.value;
        // Сохраняем в фоне
        saveToFilesystem();
    }
}

// Сборка и запуск проекта в Iframe
function saveAndRunCode() {
    try { SoundSynth.playClick(); } catch(e) {}
    const textarea = document.getElementById('ide-code-textarea');
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    
    if (!idea || !idea.projectFiles) return;
    
    // Запишем последние изменения
    if (textarea) {
        idea.projectFiles[activeFile] = textarea.value;
        saveToFilesystem();
    }
    
    const term = document.getElementById('terminal');
    if (term) term.innerHTML = "";
    
    addTerminalLine("[SYSTEM] Инициализация компиляции проекта...", "system");
    
    // Бандлинг файлов в единый HTML
    setTimeout(() => {
        let html = idea.projectFiles['index.html'] || "";
        const css = idea.projectFiles['style.css'] || "";
        const js = idea.projectFiles['app.js'] || "";
        
        // Внедрение перехватчика консоли
        const consoleRedirectScript = `
<script>
    (function() {
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        console.log = function(...args) {
            originalLog.apply(console, args);
            window.parent.postMessage({
                type: 'iframe-console',
                level: 'log',
                message: args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : String(arg)).join(' ')
            }, '*');
        };

        console.warn = function(...args) {
            originalWarn.apply(console, args);
            window.parent.postMessage({
                type: 'iframe-console',
                level: 'warn',
                message: args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : String(arg)).join(' ')
            }, '*');
        };

        console.error = function(...args) {
            originalError.apply(console, args);
            window.parent.postMessage({
                type: 'iframe-console',
                level: 'error',
                message: args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : String(arg)).join(' ')
            }, '*');
        };

        window.onerror = function(message, source, lineno, colno, error) {
            window.parent.postMessage({
                type: 'iframe-console',
                level: 'error',
                message: message + (lineno ? ' (строка ' + lineno + (colno ? ', колонка ' + colno : '') + ')' : '')
            }, '*');
            return false;
        };
    })();
</script>
`;
        if (html.includes('<head>')) {
            html = html.replace('<head>', '<head>' + consoleRedirectScript);
        } else {
            html = consoleRedirectScript + html;
        }
        
        addTerminalLine("[COMPILER] Сборка стилей style.css -> index.html", "info");
        // Заменяем ссылку на таблицу стилей на инжект
        if (html.includes('href="style.css"')) {
            html = html.replace(/<link[^>]*href="style.css"[^>]*>/i, `<style>${css}</style>`);
        } else if (html.includes("href='style.css'")) {
            html = html.replace(/<link[^>]*href='style.css'[^>]*>/i, `<style>${css}</style>`);
        } else {
            // Если не нашли тег линка, добавим стили в head
            html = html.replace('</head>', `<style>${css}</style></head>`);
        }
        
        addTerminalLine("[COMPILER] Бандлинг скриптов app.js -> index.html", "info");
        // Заменяем тег подключения js на инжект
        if (html.includes('src="app.js"')) {
            html = html.replace(/<script[^>]*src="app.js"[^>]*><\/script>/i, `<script>${js}<\/script>`);
        } else if (html.includes("src='app.js'")) {
            html = html.replace(/<script[^>]*src='app.js'[^>]*><\/script>/i, `<script>${js}<\/script>`);
        } else {
            // Если нет, просто пишем в конец body
            html = html.replace('</body>', `<script>${js}</script></body>`);
        }
        
        // Логируем остальные файлы
        Object.keys(idea.projectFiles).forEach(f => {
            if (!['index.html', 'style.css', 'app.js', 'README.md'].includes(f)) {
                addTerminalLine(`[COMPILER] Обнаружен локальный файл данных: ${f}`, "info");
            }
        });
        
        addTerminalLine("[SYSTEM] Сборка успешно завершена. Запуск контейнера iframe.", "system");
        
        // Запуск
        document.getElementById('sandbox-empty').style.display = 'none';
        const iframe = document.getElementById('sandbox-iframe');
        iframe.srcdoc = html;
        iframe.style.display = 'block';
        
        document.getElementById('browser-address').innerText = `sandbox://ideas-lab/${idea.id}/index.html`;
    }, 400);
}

function addTerminalLine(text, type = "") {
    const terminal = document.getElementById('terminal');
    if (!terminal) return;
    const line = document.createElement('div');
    line.className = `terminal-line ${type}`;
    line.innerText = text;
    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight;
}

// 3. ПОШАГОВОЕ ПЛАНИРОВАНИЕ (WIZARD STEPPER)
function updatePlanningStepperUI() {
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.planningData) return;
    
    // Активируем нужный класс шага
    for (let s = 1; s <= 6; s++) {
        const item = document.getElementById(`plan-step-item-${s}`);
        const status = document.getElementById(`step-status-${s}`);
        if (!item || !status) continue;
        
        item.classList.remove('active', 'completed');
        
        const stepVal = idea.planningData[`step${s}`] || '';
        if (s === currentPlanningStep) {
            item.classList.add('active');
            status.innerText = "⚡ В работе";
            status.style.color = "var(--accent-gold)";
        } else if (stepVal.trim() !== '') {
            item.classList.add('completed');
            status.innerText = "🟢 Готово";
            status.style.color = "var(--accent-emerald)";
        } else {
            status.innerText = "⚪ Ожидание";
            status.style.color = "var(--text-muted)";
        }
    }
    
    // Наполняем карточку шага
    const title = document.getElementById('plan-step-card-title');
    const desc = document.getElementById('plan-step-card-desc');
    const input = document.getElementById('plan-step-input');
    
    const stepDescs = {
        1: {
            title: "Шаг 1: Сформировать идею 💡",
            desc: "Опишите вашу идею подробнее. Какую основную задачу она решает и для кого предназначена?",
            placeholder: "Пример: Приложение для совместной аренды газонокосилок..."
        },
        2: {
            title: "Шаг 2: Видение & Риски 🧭",
            desc: "Проанализируем риски. Какие подводные камни могут возникнуть и кто ваши главные конкуренты?",
            placeholder: "Опишите риски или нажмите кнопку «Помощь ИИ» для автогенерации..."
        },
        3: {
            title: "Шаг 3: Стили & UI-дизайн 🎨",
            desc: "Какую визуальную тему выберем? (Bento Grid, Glassmorphism, Aurora). Укажите цвета.",
            placeholder: "Пример: Bento Grid, темно-зеленый фон с неоновыми кнопками..."
        },
        4: {
            title: "Шаг 4: Аудит безопасности 🔒",
            desc: "Какая безопасность требуется? Будут ли шифроваться данные пользователей локально?",
            placeholder: "Пример: Локальное шифрование AES-256 для личных переписок..."
        },
        5: {
            title: "Шаг 5: Архитектура бэкенда & БД 🗄️",
            desc: "Где храним данные? Опишите базовую схему таблиц базы данных и нужные API.",
            placeholder: "Пример: Таблица Users (id, name), Таблица items (id, name, ownerId)..."
        },
        6: {
            title: "Шаг 6: Генерация кода 🚀",
            desc: "Все готово к автосборке. ИИ сгенерирует файлы макета на основе всех 5 шагов планирования!",
            placeholder: "Нажмите «Сгенерировать код с ИИ» для создания проекта."
        }
    };
    
    if (title) title.innerText = stepDescs[currentPlanningStep].title;
    if (desc) desc.innerText = stepDescs[currentPlanningStep].desc;
    if (input) {
        input.placeholder = stepDescs[currentPlanningStep].placeholder;
        input.value = idea.planningData[`step${currentPlanningStep}`] || '';
        
        // На последнем шаге делаем текстовое поле неактивным (там только генерация)
        if (currentPlanningStep === 6) {
            input.disabled = true;
            input.value = "Сводный файл проекта будет сгенерирован и открыт в IDE.";
        } else {
            input.disabled = false;
        }
    }
}

function jumpToPlanningStep(stepNum) {
    try { SoundSynth.playClick(); } catch(e) {}
    currentPlanningStep = stepNum;
    updatePlanningStepperUI();
}

function saveCurrentStepInput() {
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    const input = document.getElementById('plan-step-input');
    if (idea && idea.planningData && input && currentPlanningStep < 6) {
        idea.planningData[`step${currentPlanningStep}`] = input.value;
        saveToFilesystem();
    }
}

// Кнопка Далее
function nextPlanningStep() {
    saveCurrentStepInput();
    
    if (currentPlanningStep < 6) {
        currentPlanningStep++;
        updatePlanningStepperUI();
    } else {
        // Мы на шаге 6 — запускаем генерацию на основе всего ТЗ
        runPlanningCodeGeneration();
    }
}

// Генерация содержания шага через ИИ
async function runPlanningStepAi() {
    try { SoundSynth.playClick(); } catch(e) {}
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea) return;
    
    saveCurrentStepInput();
    
    const input = document.getElementById('plan-step-input');
    if (!input) return;
    
    const systemPrompts = {
        2: `Сделай глубокий анализ подводных камней, рисков и конкурентов для идеи: "${idea.text}". Ответь кратко по пунктам (не более 3 пунктов).`,
        3: `Предложи премиальную цветовую гамму, шрифтовую пару и стиль интерфейса (например, Bento Grid с HSL палитрой) для идеи: "${idea.text}". Будь лаконичен.`,
        4: `Составь чек-лист безопасности и производительности (аудит) для разработки приложения: "${idea.text}". Будь краток (3 пункта).`,
        5: `Разработай минимальную структуру таблиц базы данных (SQL/NoSQL) и 3 основных API-эндпоинта для идеи: "${idea.text}".`
    };
    
    if (currentPlanningStep === 1) {
        showToast("Суть идеи задается вами. Начните писать детали.");
        return;
    }
    if (currentPlanningStep === 6) {
        showToast("Нажмите «Далее» для запуска генерации всего проекта!");
        return;
    }
    
    input.value = "Продумываю шаг ИИ... 🔮";
    input.disabled = true;
    
    try {
        const aiResponse = await callAI(systemPrompts[currentPlanningStep]);
        input.value = aiResponse;
        input.disabled = false;
        saveCurrentStepInput();
        updatePlanningStepperUI();
    } catch(e) {
        console.error(e);
        input.disabled = false;
        input.value = "Ошибка обращения к ИИ. Попробуйте ввести данные вручную.";
    }
}

// Финальная генерация всего проекта на основе планирования
async function runPlanningCodeGeneration() {
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.planningData) return;
    
    const term = document.getElementById('terminal');
    if (term) term.innerHTML = "";
    
    addTerminalLine("[AI] Запуск генерации проекта на основе пошагового планирования...", "system");
    addTerminalLine("[AI] Чтение шагов: Идея, Риски, Стилистика, Аудит, БД...", "info");
    
    const planText = `
    1. Суть Идеи: ${idea.planningData.step1}
    2. Риски и Конкуренты: ${idea.planningData.step2}
    3. Дизайн и Стилистика: ${idea.planningData.step3}
    4. Безопасность и Аудит: ${idea.planningData.step4}
    5. База данных и API: ${idea.planningData.step5}
    `;
    
    const prompt = `Изучи ТЗ планирования проекта:\n${planText}\n
А теперь напиши готовый интерактивный фронтенд-код прототипа.
Верни строго JSON-объект, содержащий 3 ключевых файла проекта:
{
  "index.html": "полный код HTML5 с подключением <link rel='stylesheet' href='style.css'> и <script src='app.js'></script>",
  "style.css": "полный код стилей CSS",
  "app.js": "полный интерактивный Javascript (чтобы пользователь мог кликать, вводить данные и видеть реакцию)",
  "README.md": "описание проекта на markdown"
}
Не пиши никаких пояснений вне JSON и не оборачивай ответ в markdown-теги \`\`\`json. Начни сразу с открытия фигурной скобки {.`;

    addTerminalLine("[AI] Отправка структуры ТЗ в Gemini/Grok... (Ждем ~5 сек)", "info");
    
    try {
        let responseText = await callAI(prompt);
        // Очистим markdown
        responseText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const filesObj = JSON.parse(responseText);
        idea.projectFiles = filesObj;
        await saveToFilesystem();

        addTerminalLine("[SYSTEM] Код успешно сгенерирован и разложен по файлам!", "system");
        
        // Вернемся в чат-режим и запустим сборку
        switchSandboxMode('chat');
        loadProjectFiles();
        saveAndRunCode();
        
        showToast("🎉 Проект успешно сгенерирован ИИ!");
    } catch(e) {
        console.error(e);
        addTerminalLine("[ERROR] Не удалось распарсить JSON-код модели. Запуск оффлайн-версии...", "error");
        idea.projectFiles = getDefaultProjectFiles(idea.text);
        await saveToFilesystem();
        switchSandboxMode('chat');
        loadProjectFiles();
        saveAndRunCode();
    }
}

// 4. ИИ-ДОРАБОТКА (ПРАВКИ КОДА ПО ПРОМПТУ)
async function applyRevisionPrompt() {
    try { SoundSynth.playClick(); } catch(e) {}
    const input = document.getElementById('ide-revision-input');
    if (!input) return;
    
    const revision = input.value.trim();
    if (!revision) return;
    
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;
    
    addTerminalLine(`[AI] Получен запрос на доработку: "${revision}"`, "system");
    addTerminalLine(`[AI] Анализ существующих файлов проекта...`, "info");
    
    input.value = "ИИ вносит правки в код... 🔮";
    input.disabled = true;
    
    const filesStr = JSON.stringify(idea.projectFiles, null, 2);
    const prompt = `У нас есть веб-проект, состоящий из следующих файлов:\n${filesStr}\n
Выполни следующий запрос пользователя: "${revision}". Измени существующий код или добавь новые функции в нужные файлы.
Верни строго обновленный JSON-объект со всеми файлами проекта. Не пиши пояснений вне JSON и не используй markdown-блоки.`;
    
    try {
        let responseText = await callAI(prompt);
        responseText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const filesObj = JSON.parse(responseText);
        idea.projectFiles = filesObj;
        await saveToFilesystem();

        addTerminalLine(`[SYSTEM] ИИ успешно обновил файлы проекта!`, "system");
        
        input.value = "";
        input.disabled = false;
        
        // Обновим IDE
        loadProjectFiles();
        saveAndRunCode();
        showToast("Код обновлен ИИ! ⚡");
    } catch(e) {
        console.error(e);
        addTerminalLine(`[ERROR] Не удалось применить авто-правку. Проверьте подключение.`, "error");
        input.disabled = false;
        input.value = revision;
    }
}

// Сохранение проекта папкой в рабочую директорию (через File System Access API или Capacitor Filesystem)
async function saveProjectToWorkspaceFolder() {
    try { SoundSynth.playClick(); } catch(e) {}
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;

    showToast("Экспорт проекта в папку...");

    // 1. Для мобильных устройств (Capacitor)
    if (isNative && Filesystem) {
        try {
            await checkAndroidPermissions();
            const projectDir = `LiveFolder/projects/project-${idea.id}`;
            
            // Создаем папку проекта
            try {
                await Filesystem.mkdir({
                    path: projectDir,
                    directory: 'DOCUMENTS',
                    recursive: true
                });
            } catch (dirErr) {
                console.log("Папка проекта уже существует:", dirErr);
            }

            // Записываем все файлы
            for (const [filename, content] of Object.entries(idea.projectFiles)) {
                await Filesystem.writeFile({
                    path: `${projectDir}/${filename}`,
                    directory: 'DOCUMENTS',
                    data: content,
                    encoding: 'utf8'
                });
            }
            showToast(`🟢 Папка проекта создана в Документах: LiveFolder/projects/project-${idea.id}/`);
        } catch (err) {
            console.error("Ошибка сохранения папки на мобильном:", err);
            showToast("🔴 Не удалось сохранить папку проекта.");
        }
        return;
    }

    // 2. Для веб-версии с подключенной папкой через File System Access API (dirHandle)
    if (dirHandle) {
        try {
            // Создаем/открываем поддиректорию projects
            const projectsDirHandle = await dirHandle.getDirectoryHandle('projects', { create: true });
            // Создаем поддиректорию конкретного проекта
            const projectDirHandle = await projectsDirHandle.getDirectoryHandle(`project-${idea.id}`, { create: true });

            // Записываем все файлы
            for (const [filename, content] of Object.entries(idea.projectFiles)) {
                const fileHandle = await projectDirHandle.getFileHandle(filename, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(content);
                await writable.close();
            }
            showToast(`🟢 Проект сохранен папкой на диск в: projects/project-${idea.id}/`);
        } catch (err) {
            console.error("Ошибка сохранения папки на ПК:", err);
            showToast("🔴 Не удалось записать папку на диск. Проверьте разрешения.");
        }
        return;
    }

    // 3. Фолбэк, если папка не подключена в вебе
    showToast("⚠️ Рабочая папка не подключена! Подключите её в Настройках или скачайте ZIP-архив.");
}

// 5. ДИНАМИЧЕСКИЙ ЭКСПОРТ В ZIP С ИСПОЛЬЗОВАНИЕМ JSZIP
function downloadProjectZIP() {
    try { SoundSynth.playClick(); } catch(e) {}
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) return;
    
    showToast("Подготовка ZIP-архива...");
    
    // Проверим, загружен ли JSZip
    if (typeof window.JSZip === 'undefined') {
        const script = document.createElement('script');
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
        script.onload = () => {
            generateZIP(idea);
        };
        script.onerror = () => {
            showToast("Не удалось загрузить JSZip. Скачивание index.html...");
            downloadSingleHTMLFallback(idea);
        };
        document.body.appendChild(script);
    } else {
        generateZIP(idea);
    }
}

function generateZIP(idea) {
    const zip = new window.JSZip();
    
    Object.entries(idea.projectFiles).forEach(([filename, content]) => {
        zip.file(filename, content);
    });
    
    zip.generateAsync({type:"blob"}).then(function(content) {
        const url = window.URL.createObjectURL(content);
        const a = document.createElement("a");
        a.href = url;
        a.download = `livefolder-project-${idea.id}.zip`;
        a.click();
        window.URL.revokeObjectURL(url);
        showToast("📁 ZIP-архив успешно скачан!");
    });
}

function downloadSingleHTMLFallback(idea) {
    // Сборка консолидированного HTML
    let html = idea.projectFiles['index.html'] || "";
    const css = idea.projectFiles['style.css'] || "";
    const js = idea.projectFiles['app.js'] || "";
    
    html = html.replace(/<link[^>]*href="style.css"[^>]*>/i, `<style>${css}</style>`);
    html = html.replace(/<script[^>]*src="app.js"[^>]*><\/script>/i, `<script>${js}<\/script>`);
    
    const blob = new Blob([html], {type: "text/html;charset=utf-8"});
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `index.html`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// 6. СИНТЕЗ НЕСКОЛЬКИХ ИДЕЙ (ЧЕКЛИСТ)
function openMultiIdeaModal() {
    try { SoundSynth.playClick(); } catch(e) {}
    const modal = document.getElementById('multi-idea-modal');
    const container = document.getElementById('multi-idea-list');
    if (!modal || !container) return;
    
    container.innerHTML = "";
    
    const projects = ideas.filter(i => 
        i.category === 'Проект' || i.category === 'Идея' || i.category === 'Проекты' || i.category === 'Идеи'
    );
    
    if (projects.length === 0) {
        container.innerHTML = `<div style="color:var(--text-muted); font-size:0.8rem;">Нет идей для слияния. Добавьте мысли.</div>`;
    } else {
        projects.forEach(p => {
            const label = document.createElement('label');
            label.style.display = 'flex';
            label.style.alignItems = 'center';
            label.style.gap = '0.5rem';
            label.style.fontSize = '0.8rem';
            label.style.color = 'var(--text-main)';
            label.style.cursor = 'pointer';
            
            label.innerHTML = `<input type="checkbox" class="multi-idea-checkbox" value="${p.id}"> <span>[${p.category}] ${p.text.substring(0, 50)}...</span>`;
            container.appendChild(label);
        });
    }
    
    modal.classList.add('active');
}

// Закрытие модалки
function closeMultiIdeaModal() {
    try { SoundSynth.playClick(); } catch(e) {}
    const modal = document.getElementById('multi-idea-modal');
    if (modal) modal.classList.remove('active');
}

async function compileMultipleIdeas() {
    try { SoundSynth.playClick(); } catch(e) {}
    const checkboxes = document.querySelectorAll('.multi-idea-checkbox:checked');
    if (checkboxes.length < 2) {
        showToast("⚠️ Пожалуйста, выберите минимум 2 идеи для слияния!");
        return;
    }
    
    closeMultiIdeaModal();
    
    const selectedIds = Array.from(checkboxes).map(cb => cb.value);
    const selectedThoughts = ideas.filter(i => selectedIds.includes(i.id));
    
    const mergedTitle = "Интеграция: " + selectedThoughts.map(t => t.text.substring(0, 15)).join(" + ") + "...";
    const mergedPromptText = "Объединенная концепция на основе следующих идей:\n" + selectedThoughts.map((t, idx) => `${idx+1}. ${t.text}`).join("\n");
    
    // Создаем новую мысль с категорией Проекты
    const newThought = {
        id: Date.now().toString(),
        text: mergedTitle,
        category: "Проекты",
        createdAt: new Date().toISOString(),
        status: "growing",
        projectFiles: null,
        planningData: {
            step1: mergedPromptText,
            step2: '',
            step3: '',
            step4: '',
            step5: ''
        }
    };
    
    ideas.push(newThought);
    await saveToFilesystem();

    // Переключим selector на новую мысль
    currentSandboxProjectId = newThought.id;
    updateSandboxSelector();
    const select = document.getElementById('sandbox-select');
    if (select) select.value = newThought.id;
    
    loadProjectFiles();
    
    // Сразу сгенерируем код через ИИ
    showToast("Запуск синтеза идей через ИИ... ⚛️");
    currentPlanningStep = 6;
    updatePlanningStepperUI();
    runPlanningCodeGeneration();
}

// Заглушка вызова AI в песочнице
async function callAI(promptText) {
    if (typeof callGeminiAPI === 'function') {
        return await callGeminiAPI(promptText);
    }
    return simulateAiResponse(promptText);
}

// Слушатель сообщений от iframe для вывода консоли в терминал
window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'iframe-console') {
        const level = event.data.level;
        const msg = event.data.message;
        if (level === 'error') {
            addTerminalLine(`[CONSOLE ERROR] ${msg}`, 'error');
        } else if (level === 'warn') {
            addTerminalLine(`[CONSOLE WARN] ${msg}`, 'system'); // Подсвечиваем желтым/золотым
        } else {
            addTerminalLine(`[CONSOLE LOG] ${msg}`, 'info'); // Подсвечиваем синим
        }
    }
});

// ===================================================
// ГИТХАБ ИНТЕГРАЦИЯ ДЛЯ ВЫГРУЗКИ НАБРОСКОВ И ПРОЕКТОВ
// ===================================================

function openGitHubModal() {
    try { SoundSynth.playClick(); } catch(e) {}
    const modal = document.getElementById('github-modal');
    if (modal) {
        modal.classList.add('active');
        showGitHubView();
    }
}

function closeGitHubModal() {
    try { SoundSynth.playClick(); } catch(e) {}
    const modal = document.getElementById('github-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function resetGitHubModalStatus() {
    showGitHubView();
}

function retryGitHubPush() {
    pushProjectToGitHub();
}

async function connectGitHub() {
    const tokenInput = document.getElementById('github-token-input');
    const token = tokenInput ? tokenInput.value.trim() : '';
    if (!token) {
        showToast("⚠️ Введите Personal Access Token (PAT).");
        return;
    }

    showToast("Проверка токена...");
    try {
        const res = await fetch('https://api.github.com/user', {
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });
        
        if (!res.ok) {
            throw new Error(`Неверный токен: ${res.statusText}`);
        }

        const userData = await res.json();
        localStorage.setItem('github_pat', token);
        localStorage.setItem('github_username', userData.login);
        localStorage.setItem('github_avatar', userData.avatar_url);

        showToast(`Успешно подключено: @${userData.login}`);
        showGitHubView();
    } catch (err) {
        showToast(`❌ Ошибка авторизации: ${err.message}`);
    }
}

function disconnectGitHub() {
    localStorage.removeItem('github_pat');
    localStorage.removeItem('github_username');
    localStorage.removeItem('github_avatar');
    showToast("GitHub аккаунт отключен");
    showGitHubView();
}

function showGitHubView() {
    const token = localStorage.getItem('github_pat');
    const unauthView = document.getElementById('github-view-unauth');
    const authView = document.getElementById('github-view-auth');
    const statusView = document.getElementById('github-view-status');

    if (statusView) statusView.style.display = 'none';

    if (token) {
        if (unauthView) unauthView.style.display = 'none';
        if (authView) authView.style.display = 'flex';

        const username = localStorage.getItem('github_username') || 'username';
        const avatar = localStorage.getItem('github_avatar') || '';
        
        const usernameEl = document.getElementById('github-user-name');
        const avatarEl = document.getElementById('github-user-avatar');
        if (usernameEl) usernameEl.innerText = username;
        if (avatarEl) avatarEl.src = avatar;

        suggestGithubRepoName();
    } else {
        if (unauthView) unauthView.style.display = 'flex';
        if (authView) authView.style.display = 'none';
    }
}

function suggestGithubRepoName() {
    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    const repoInput = document.getElementById('github-repo-input');
    if (!repoInput) return;

    if (idea) {
        let text = idea.text || 'my-project';
        
        // Транслитерация кириллицы
        const ru = {
            'а':'a', 'б':'b', 'в':'v', 'г':'g', 'д':'d', 'е':'e', 'ё':'e', 'ж':'zh', 'з':'z', 'и':'i', 'й':'y', 'к':'k', 'л':'l', 'м':'m', 'н':'n', 'о':'o', 'п':'p', 'р':'r', 'с':'s', 'т':'t', 'у':'u', 'ф':'f', 'х':'h', 'ц':'c', 'ч':'ch', 'ш':'sh', 'щ':'shch', 'ь':'', 'ы':'y', 'ъ':'', 'э':'e', 'ю':'yu', 'я':'ya',
            'А':'A', 'Б':'B', 'В':'V', 'Г':'G', 'Д':'D', 'Е':'E', 'Ё':'E', 'Ж':'Zh', 'З':'Z', 'И':'I', 'Й':'Y', 'К':'K', 'Л':'L', 'М':'M', 'Н':'N', 'О':'O', 'П':'P', 'Р':'R', 'С':'S', 'Т':'T', 'У':'U', 'Ф':'F', 'Х':'H', 'Ц':'C', 'Ч':'Ch', 'Ш':'Sh', 'Щ':'Shch', 'Ь':'', 'Ы':'Y', 'Ъ':'', 'Э':'E', 'Ю':'Yu', 'Я':'Ya'
        };
        let slug = text.split('').map(char => ru[char] || char).join('');
        
        slug = slug.toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '') // убираем недопустимые символы
            .trim()
            .replace(/[\s-]+/g, '-')     // заменяем пробелы и дефисы на один дефис
            .substring(0, 40);           // ограничиваем длину

        slug = slug.replace(/^-+|-+$/g, ''); // убираем дефисы по краям

        if (!slug || slug === '-') slug = 'livefolder-project';
        repoInput.value = slug;
    } else {
        repoInput.value = 'livefolder-project';
    }
}

async function pushProjectToGitHub() {
    // Запрашиваем разрешение на системные уведомления
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    const token = localStorage.getItem('github_pat');
    if (!token) {
        showToast("⚠️ Пожалуйста, подключите аккаунт GitHub.");
        return;
    }

    const repoInput = document.getElementById('github-repo-input');
    const repoName = repoInput ? repoInput.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') : '';
    if (!repoName) {
        showToast("⚠️ Пожалуйста, введите корректное имя репозитория.");
        return;
    }

    const idea = ideas.find(i => i.id === currentSandboxProjectId);
    if (!idea || !idea.projectFiles) {
        showToast("⚠️ Нет активного проекта для экспорта.");
        return;
    }

    const isPrivate = document.getElementById('github-private-check').checked;
    const branch = document.getElementById('github-branch-input').value.trim() || 'main';
    const commitMsg = document.getElementById('github-commit-message').value.trim() || 'Upload prototype from LiveFolder';

    // Показываем панель статуса
    document.getElementById('github-view-auth').style.display = 'none';
    document.getElementById('github-view-status').style.display = 'flex';
    document.getElementById('github-status-spinner').style.display = 'block';
    document.getElementById('github-status-icon').style.display = 'none';
    document.getElementById('github-success-actions').style.display = 'none';
    document.getElementById('github-error-actions').style.display = 'none';
    
    document.getElementById('github-status-title').innerText = "Выгрузка на GitHub...";
    document.getElementById('github-status-desc').innerText = "Инициализация...";

    const updateStep = (id, status, text) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (status === 'active') {
            el.innerHTML = `⏳ ${text}`;
            el.style.color = 'var(--accent-purple)';
        } else if (status === 'success') {
            el.innerHTML = `✅ ${text}`;
            el.style.color = 'var(--accent-emerald)';
        } else if (status === 'error') {
            el.innerHTML = `❌ ${text}`;
            el.style.color = 'var(--accent-rose)';
        } else {
            el.innerHTML = `🔘 ${text}`;
            el.style.color = 'var(--text-muted)';
        }
    };

    updateStep('step-gh-auth', 'active', 'Авторизация на GitHub...');
    updateStep('step-gh-repo', 'pending', 'Подготовка репозитория...');
    updateStep('step-gh-files', 'pending', 'Создание дерева файлов...');
    updateStep('step-gh-commit', 'pending', 'Публикация коммита...');

    const headers = {
        'Authorization': `token ${token}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
    };

    try {
        // 1. Получаем имя пользователя
        const userRes = await fetch('https://api.github.com/user', { headers });
        if (!userRes.ok) throw new Error(`Ошибка авторизации: ${userRes.status} ${userRes.statusText}`);
        const userData = await userRes.json();
        const owner = userData.login;
        updateStep('step-gh-auth', 'success', `Авторизован: @${owner}`);

        // 2. Проверяем репозиторий
        updateStep('step-gh-repo', 'active', 'Подготовка репозитория...');
        let repoExists = false;
        const checkRepoRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}`, { headers });
        if (checkRepoRes.ok) {
            repoExists = true;
            updateStep('step-gh-repo', 'success', `Репозиторий найден: ${repoName}`);
        } else if (checkRepoRes.status === 404) {
            // Создаем новый репозиторий
            document.getElementById('github-status-desc').innerText = `Создание репозитория ${repoName}...`;
            const createRepoRes = await fetch('https://api.github.com/user/repos', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    name: repoName,
                    private: isPrivate,
                    description: `Prototype built in LiveFolder: ${idea.text.substring(0, 100)}`
                })
            });
            if (!createRepoRes.ok) {
                const errData = await createRepoRes.json().catch(() => ({}));
                throw new Error(`Не удалось создать репозиторий: ${errData.message || createRepoRes.statusText}`);
            }
            updateStep('step-gh-repo', 'success', `Репозиторий создан: ${repoName}`);
        } else {
            throw new Error(`Ошибка при проверке репозитория: ${checkRepoRes.statusText}`);
        }

        // 3. Получаем SHA ветки
        document.getElementById('github-status-desc').innerText = 'Получение ссылки на ветку...';
        let baseTreeSha = null;
        let parentCommitSha = null;
        let isNewBranch = false;

        const refRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/ref/heads/${branch}`, { headers });
        if (refRes.ok) {
            const refData = await refRes.json();
            parentCommitSha = refData.object.sha;
            
            // Получаем SHA дерева предыдущего коммита
            const commitRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/commits/${parentCommitSha}`, { headers });
            if (commitRes.ok) {
                const commitData = await commitRes.json();
                baseTreeSha = commitData.tree.sha;
            }
        } else if (refRes.status === 404 || !repoExists) {
            isNewBranch = true;
        } else {
            throw new Error(`Ошибка получения ветки: ${refRes.statusText}`);
        }

        // 4. Создаем дерево файлов
        updateStep('step-gh-files', 'active', 'Создание дерева файлов...');
        document.getElementById('github-status-desc').innerText = 'Загрузка дерева файлов...';
        
        const treeItems = Object.entries(idea.projectFiles).map(([filename, content]) => {
            return {
                path: filename,
                mode: '100644',
                type: 'blob',
                content: content
            };
        });

        const treeBody = { tree: treeItems };
        if (baseTreeSha) {
            treeBody.base_tree = baseTreeSha;
        }

        const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/trees`, {
            method: 'POST',
            headers,
            body: JSON.stringify(treeBody)
        });
        if (!treeRes.ok) {
            const errData = await treeRes.json().catch(() => ({}));
            throw new Error(`Не удалось создать дерево файлов: ${errData.message || treeRes.statusText}`);
        }
        const treeData = await treeRes.json();
        const newTreeSha = treeData.sha;
        updateStep('step-gh-files', 'success', `Файлы упакованы (${treeItems.length} шт.)`);

        // 5. Создаем коммит
        updateStep('step-gh-commit', 'active', 'Публикация коммита...');
        document.getElementById('github-status-desc').innerText = 'Запись коммита...';
        const commitBody = {
            message: commitMsg,
            tree: newTreeSha
        };
        if (parentCommitSha) {
            commitBody.parents = [parentCommitSha];
        }

        const newCommitRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/git/commits`, {
            method: 'POST',
            headers,
            body: JSON.stringify(commitBody)
        });
        if (!newCommitRes.ok) {
            throw new Error(`Не удалось создать коммит: ${newCommitRes.statusText}`);
        }
        const newCommitData = await newCommitRes.json();
        const newCommitSha = newCommitData.sha;

        // 6. Обновляем ветку
        document.getElementById('github-status-desc').innerText = 'Обновление указателя ветки...';
        let refUpdateUrl = `https://api.github.com/repos/${owner}/${repoName}/git/refs/heads/${branch}`;
        let refMethod = 'PATCH';
        let refBody = { sha: newCommitSha, force: true };

        if (isNewBranch) {
            refUpdateUrl = `https://api.github.com/repos/${owner}/${repoName}/git/refs`;
            refMethod = 'POST';
            refBody = {
                ref: `refs/heads/${branch}`,
                sha: newCommitSha
            };
        }

        const updateRefRes = await fetch(refUpdateUrl, {
            method: refMethod,
            headers,
            body: JSON.stringify(refBody)
        });
        if (!updateRefRes.ok) {
            const errData = await updateRefRes.json().catch(() => ({}));
            throw new Error(`Не удалось обновить ветку: ${errData.message || updateRefRes.statusText}`);
        }
        updateStep('step-gh-commit', 'success', `Выгружено на ветку ${branch}!`);

        // Завершение с успехом
        document.getElementById('github-status-spinner').style.display = 'none';
        document.getElementById('github-status-icon').style.display = 'block';
        document.getElementById('github-status-icon').innerText = '🎉';
        document.getElementById('github-status-title').innerText = "Успешно отправлено!";
        document.getElementById('github-status-desc').innerText = `Проект скопирован в репозиторий ${owner}/${repoName}.`;
        
        const repoLink = document.getElementById('github-repo-link');
        if (repoLink) {
            repoLink.href = `https://github.com/${owner}/${repoName}`;
            repoLink.style.display = 'inline-block';
        }
        document.getElementById('github-success-actions').style.display = 'flex';
        showToast("🚀 Проект успешно экспортирован на GitHub!");

        // Отправка системного уведомления
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const notification = new Notification("Экспорт на GitHub завершен! 🎉", {
                body: `Проект успешно скопирован в репозиторий ${owner}/${repoName} (${branch}). Нажмите, чтобы открыть.`,
                icon: "icon.png"
            });
            notification.onclick = function() {
                window.open(`https://github.com/${owner}/${repoName}`, '_blank');
                notification.close();
            };
        }

    } catch (err) {
        console.error(err);
        document.getElementById('github-status-spinner').style.display = 'none';
        document.getElementById('github-status-icon').style.display = 'block';
        document.getElementById('github-status-icon').innerText = '❌';
        document.getElementById('github-status-title').innerText = "Ошибка экспорта";
        document.getElementById('github-status-desc').innerText = err.message;
        document.getElementById('github-error-actions').style.display = 'flex';
        showToast(`❌ Ошибка: ${err.message}`);

        // Отправка системного уведомления об ошибке
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification("Ошибка экспорта на GitHub ❌", {
                body: `Не удалось экспортировать проект в репозиторий ${repoName || 'unknown'}. Ошибка: ${err.message}`,
                icon: "icon.png"
            });
        }
    }
}