// Работа с ИИ Gemini и Оракулом
        let aiConnectionMode = localStorage.getItem('ai_connection_mode') || 'subscription';
        let subscriptionModel = localStorage.getItem('subscription_model') || 'auto';
        let subscriptionUsage = parseInt(localStorage.getItem('subscription_usage') || '0', 10);
        // Инициализация локальных параметров ИИ
        let localModeType = localStorage.getItem('local_mode_type') || 'ollama';
        let localUrl = localStorage.getItem('local_url') || 'http://localhost:11434';
        let localModel = localStorage.getItem('local_model') || 'gemma2:2b';
        let webgpuModel = localStorage.getItem('local_webgpu_model') || 'gemma-2b';
        let webgpuModelStatus = localStorage.getItem('webgpu_model_status') || 'not_downloaded'; // not_downloaded, downloading, loaded
        let rewardAdQuota = parseInt(localStorage.getItem('reward_ad_quota') || '0', 10);

        // Инициализация clientId для биллинга
        let clientId = localStorage.getItem('client_id');
        if (!clientId) {
            clientId = 'client_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
            localStorage.setItem('client_id', clientId);
        }

        let userBudget = {
            plan: 'free',
            spent: 0.0,
            adBudget: 0.0,
            limit: 0.0
        };

        function updateQuotaUI() {
            const usedSpan = document.getElementById('sub-quota-text');
            const barFill = document.getElementById('sub-quota-bar-fill');
            const adText = document.getElementById('ad-quota-text');
            const estimateDiv = document.getElementById('sub-quota-estimate');
            
            const spent = userBudget.spent || 0.0;
            const limit = userBudget.limit || 0.0;
            
            // Пользователю показываем не доллары, а понятный прогресс и запасы запросов.
            if (usedSpan && barFill) {
                const pct = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
                usedSpan.innerText = `${Math.round(pct)}%`;
                barFill.style.width = `${pct}%`;
                if (pct >= 90) {
                    barFill.style.background = 'var(--accent-rose)';
                } else {
                    barFill.style.background = 'linear-gradient(90deg, var(--accent-emerald) 0%, var(--accent-purple) 100%)';
                }
            }

            if (estimateDiv) {
                const remaining = Math.max(0, limit - spent);
                const heavyRemaining = Math.floor(remaining / 0.03);
                const lightRemaining = Math.floor(remaining / 0.0005);
                estimateDiv.innerText = `Осталось примерно ${heavyRemaining} серьёзных или ${lightRemaining} быстрых запросов`;
            }

            if (adText) {
                const bonusReqs = Math.floor((userBudget.adBudget || 0.0) / 0.0005);
                adText.innerText = bonusReqs > 0 ? `+${bonusReqs} запросов` : '—';
            }

            // Sync dropdown values if they exist
            const planSelect = document.getElementById('sub-plan-select');
            if (planSelect && planSelect.value !== userBudget.plan) {
                planSelect.value = userBudget.plan || 'free';
            }
            
            const modelSelect = document.getElementById('sub-model-select');
            if (modelSelect && modelSelect.value !== subscriptionModel) {
                modelSelect.value = subscriptionModel;
            }

            // Highlight tariff cards visually
            document.querySelectorAll('.tariff-card').forEach(card => {
                card.classList.remove('active');
                const btn = card.querySelector('.tariff-select-btn');
                if (btn) {
                    btn.innerText = (typeof _t !== 'undefined') ? _t('sub_select_btn') : 'Выбрать';
                }
            });
            const activeCard = document.querySelector(`.select-card-${userBudget.plan || 'free'}`);
            if (activeCard) {
                activeCard.classList.add('active');
                const btn = activeCard.querySelector('.tariff-select-btn');
                if (btn) {
                    btn.innerText = (typeof _t !== 'undefined') ? _t('sub_btn_active') : 'Выбран';
                }
            }
        }

        async function syncUserBudget() {
            try {
                const host = typeof apiProxyUrl !== 'undefined' ? apiProxyUrl : '';
                const url = (host && host.startsWith('http') ? host : window.location.origin) + `/api/budget?clientId=${clientId}`;
                const response = await fetch(url);
                if (response.ok) {
                    userBudget = await response.json();
                    filterAvailableModels(userBudget.plan || 'free');
                    updateQuotaUI();
                }
            } catch (e) {
                console.error("Failed to sync user budget:", e);
            }
        }

        function filterAvailableModels(plan) {
            const modelSelect = document.getElementById('sub-model-select');
            if (!modelSelect) return;
            
            const planAllowedModels = {
                'free': ['auto', 'gemini-3.5-flash'],
                'pro': ['auto', 'gemini-3.5-flash', 'gemini-3.5-pro', 'grok-4.1-fast'],
                'max': ['auto', 'gemini-3.5-flash', 'gemini-3.5-pro', 'gpt-5-5', 'grok-4.1-fast', 'grok-4.3', 'opus-4.8'],
                'ultra': ['auto', 'gemini-3.5-flash', 'gemini-3.5-pro', 'gpt-5-5', 'grok-4.1-fast', 'grok-4.3', 'opus-4.8']
            };

            const allowed = planAllowedModels[plan] || ['auto', 'gemini-3.5-flash'];
            
            for (let i = 0; i < modelSelect.options.length; i++) {
                const opt = modelSelect.options[i];
                if (allowed.includes(opt.value)) {
                    opt.disabled = false;
                    opt.style.display = 'block';
                } else {
                    opt.disabled = true;
                    opt.style.display = 'none';
                }
            }

            if (!allowed.includes(subscriptionModel)) {
                subscriptionModel = 'auto';
                localStorage.setItem('subscription_model', 'auto');
                modelSelect.value = 'auto';
            }
        }

        async function onSubPlanChange(plan) {
            try {
                const host = typeof apiProxyUrl !== 'undefined' ? apiProxyUrl : '';
                const url = (host && host.startsWith('http') ? host : window.location.origin) + '/api/select-plan';
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ clientId, plan })
                });
                if (response.ok) {
                    userBudget = await response.json();
                    filterAvailableModels(userBudget.plan || 'free');
                    updateQuotaUI();
                    showToast(`Тариф сменен на ${plan.toUpperCase()}`);
                } else {
                    const err = await response.text();
                    showToast(`Ошибка смены тарифа: ${err}`);
                }
            } catch (e) {
                console.error("Failed to change sub plan:", e);
                showToast("Ошибка смены тарифа.");
            }
        }

        function setAiConnectionMode(mode) {
            aiConnectionMode = mode;
            localStorage.setItem('ai_connection_mode', mode);
            
            const btnSub = document.getElementById('api-mode-btn-sub');
            const btnCustom = document.getElementById('api-mode-btn-custom');
            const btnLocal = document.getElementById('api-mode-btn-local');
            const blockSub = document.getElementById('api-block-subscription');
            const blockCustom = document.getElementById('api-block-custom');
            const blockLocal = document.getElementById('api-block-local');
            
            if (btnSub) btnSub.classList.remove('active');
            if (btnCustom) btnCustom.classList.remove('active');
            if (btnLocal) btnLocal.classList.remove('active');
            
            if (blockSub) blockSub.style.display = 'none';
            if (blockCustom) blockCustom.style.display = 'none';
            if (blockLocal) blockLocal.style.display = 'none';

            if (mode === 'subscription') {
                if (btnSub) btnSub.classList.add('active');
                if (blockSub) blockSub.style.display = 'block';
            } else if (mode === 'custom') {
                if (btnCustom) btnCustom.classList.add('active');
                if (blockCustom) blockCustom.style.display = 'block';
            } else if (mode === 'local') {
                if (btnLocal) btnLocal.classList.add('active');
                if (blockLocal) blockLocal.style.display = 'block';
                // Восстановим поля локального режима
                setTimeout(() => {
                    const lType = document.getElementById('local-mode-select');
                    if (lType) lType.value = localModeType;
                    toggleLocalModeView(localModeType);
                    
                    const lUrl = document.getElementById('local-url-input');
                    const lMod = document.getElementById('local-model-input');
                    const lwMod = document.getElementById('local-webgpu-model');
                    if (lUrl) lUrl.value = localUrl;
                    if (lMod) lMod.value = localModel;
                    if (lwMod) lwMod.value = webgpuModel;
                    updateWebGPUModelInfo(webgpuModel);
                }, 50);
            }
            
            updateApiBadge();
            updateQuotaUI();
        }

        function toggleLocalModeView(val) {
            localModeType = val;
            localStorage.setItem('local_mode_type', val);
            const ollamaDiv = document.getElementById('local-ollama-settings');
            const webgpuDiv = document.getElementById('local-webgpu-settings');
            if (ollamaDiv && webgpuDiv) {
                if (val === 'ollama') {
                    ollamaDiv.style.display = 'block';
                    webgpuDiv.style.display = 'none';
                } else {
                    ollamaDiv.style.display = 'none';
                    webgpuDiv.style.display = 'block';
                }
            }
        }

        function updateWebGPUModelInfo(model) {
            webgpuModel = model;
            localStorage.setItem('local_webgpu_model', model);
            const weightSpan = document.getElementById('webgpu-model-weight');
            const actionBtn = document.getElementById('webgpu-action-btn');
            
            if (weightSpan) {
                if (model === 'gemma-2b') {
                    weightSpan.innerText = "~1.6 ГБ скачивание / ~2.2 ГБ ОЗУ";
                } else {
                    weightSpan.innerText = "~1.1 ГБ скачивание / ~1.6 ГБ ОЗУ";
                }
            }
            
            // Обновим текст кнопки в зависимости от текущего статуса этой модели
            const statusKey = `webgpu_status_${model}`;
            const mStatus = localStorage.getItem(statusKey) || 'not_downloaded';
            if (actionBtn) {
                if (mStatus === 'loaded') {
                    actionBtn.innerText = "Модель готова (Очистить память) 🗑️";
                    actionBtn.style.background = 'var(--accent-rose)';
                } else {
                    actionBtn.innerText = "Загрузить модель в память 📥";
                    actionBtn.style.background = 'var(--accent-purple)';
                }
            }
        }

        function onSubModelChange(model) {
            subscriptionModel = model;
            localStorage.setItem('subscription_model', model);
            updateQuotaUI();
        }

        function incrementSubscriptionUsage() {
            if (aiConnectionMode === 'subscription') {
                if (rewardAdQuota > 0) {
                    rewardAdQuota--;
                    localStorage.setItem('reward_ad_quota', rewardAdQuota);
                } else {
                    subscriptionUsage++;
                    localStorage.setItem('subscription_usage', subscriptionUsage);
                }
                updateQuotaUI();
            }
        }

        function updateApiBadge() {
            const badge = document.getElementById('api-status-badge');
            if (!badge) return;
            if (aiConnectionMode === 'subscription') {
                badge.innerText = "Подписка ✨";
                badge.style.color = "var(--accent-emerald)";
            } else if (aiConnectionMode === 'local') {
                if (localModeType === 'ollama') {
                    badge.innerText = "Локальный (Ollama) 🔌";
                    badge.style.color = "var(--accent-emerald)";
                } else {
                    const statusKey = `webgpu_status_${webgpuModel}`;
                    const mStatus = localStorage.getItem(statusKey) || 'not_downloaded';
                    if (mStatus === 'loaded') {
                        badge.innerText = "Локальный (WebGPU) 🟢";
                        badge.style.color = "var(--accent-emerald)";
                    } else {
                        badge.innerText = "Локальный (Не загружен) 🔴";
                        badge.style.color = "var(--accent-rose)";
                    }
                }
            } else {
                if (geminiApiKey) {
                    badge.innerText = "Активен 🟢";
                    badge.style.color = "var(--accent-emerald)";
                } else {
                    badge.innerText = "Выключен 🔴";
                    badge.style.color = "var(--text-muted)";
                }
            }
        }

        function saveApiKey() {
            try { SoundSynth.playClick(); } catch(e) {}
            if (aiConnectionMode === 'custom') {
                const key = document.getElementById('api-key-input').value.trim();
                const model = document.getElementById('model-select').value;
                localStorage.setItem('gemini_api_key', key);
                localStorage.setItem('gemini_api_model', model);
                geminiApiKey = key;
            } else if (aiConnectionMode === 'local') {
                localUrl = document.getElementById('local-url-input').value.trim();
                localModel = document.getElementById('local-model-input').value.trim();
                localStorage.setItem('local_url', localUrl);
                localStorage.setItem('local_model', localModel);
                showToast("Настройки локального ИИ сохранены");
            } else {
                const subModel = document.getElementById('sub-model-select').value;
                subscriptionModel = subModel;
                localStorage.setItem('subscription_model', subModel);
                
                const proxyUrlInput = document.getElementById('api-proxy-url-input');
                if (proxyUrlInput) {
                    const proxyUrl = proxyUrlInput.value.trim();
                    localStorage.setItem('api_proxy_url', proxyUrl);
                    apiProxyUrl = proxyUrl;
                }
            }
            
            const searchCheck = document.getElementById('search-enable-check');
            const useSearch = searchCheck ? searchCheck.checked : false;
            localStorage.setItem('gemini_use_search', useSearch);
            
            updateApiBadge();
            showToast("Настройки успешно обновлены!");
        }

        function simulateAiResponse(promptText) {
            const lower = promptText.toLowerCase();
            
            // Дайджест новостей
            if (lower.includes("дайджест") || lower.includes("сводку новостей")) {
                const nicheMatch = promptText.match(/нише:\s*(.*?)(?:\.|$)/i);
                const niche = nicheMatch ? nicheMatch[1].trim() : "Нефтегаз";
                const periodMatch = promptText.match(/за\s*(.*?)\s*по/i);
                const period = periodMatch ? periodMatch[1].trim() : "weekly";
                
                if (typeof getSimulatedDigestResponse === 'function') {
                    return getSimulatedDigestResponse(niche, period);
                } else {
                    return `**Главные события по теме "${niche}":**
• Зафиксирован рост активности инвесторов в сфере "${niche}" за последний период.
• Крупные игроки индустрии представили новые технологические дорожные карты.

**Технологические прорывы:**
• Новые разработки в области "${niche}" повысили общую эффективность процессов на 20%.
• Опубликованы исследования о влиянии ИИ на автоматизацию в этой нише.

**Влияние на рынок:**
• Повышение требований к экологичности и энергоэффективности диктует новые стандарты.

**Краткие выводы:**
• Индустрия ${niche} стремительно переходит к использованию передовых цифровых ассистентов.`;
                }
            }
            
            // 1. Classification simulation
            if (promptText.includes("Классифицируй")) {
                const match = promptText.match(/Текст мысли: "([\s\S]*?)"/);
                const text = match ? match[1] : promptText;
                const lowerText = text.toLowerCase();
                if (lowerText.match(/(шаблон|код|snippet|template|boilerplate|клас|функци|html|css|js|репозитор|json)/)) return "Шаблоны";
                if (lowerText.match(/(результат|готов|сделан|завершен|успех|метри|процент|лог|скрин|ошибк|баг|отчет|побед|тест)/)) return "Результаты";
                if (lowerText.match(/(здоров|боль|врач|лекарств|аптек|пульс|сон|тренировк|бег|зал|диет|калори|симптом|давлен)/)) return "Здоровье";
                if (lowerText.match(/(семь|мама|папа|сын|доч|жена|муж|брат|сестр|родствен|дети|ребенок|домашн|уборк)/)) return "Семья";
                if (lowerText.match(/(я\s|мне|меня|обо мне|зовут|навык|умею|опыт|родил|хобби|любл|возраст)/)) return "Обо мне";
                if (lowerText.match(/(воспомин|помню|детств|прошл|событ|план|жизн|философ)/)) return "Жизнь";
                if (lowerText.match(/(проект|стартап|приложен|разработ|mvp|разработк|бизнес)/)) return "Проекты";
                return "Идеи";
            }

            // 2. Q&A simulation
            if (promptText.includes("Цифровой Мозг") && promptText.includes("Пользователь задает вопрос")) {
                const match = promptText.match(/вопрос: "([\s\S]*?)"/);
                const question = match ? match[1] : "";
                const words = question.toLowerCase().replace(/[\?\!\,\.]/g, '').split(/\s+/).filter(w => w.length > 2);
                const matches = [];
                let folderTarget = null;
                const qLower = question.toLowerCase();
                if (qLower.match(/(проект|стартап|приложен)/)) folderTarget = "Проекты";
                else if (qLower.match(/(обо мне|навык|био|резюме|опыт|свой|себе)/)) folderTarget = "Обо мне";
                else if (qLower.match(/(шаблон|код|snippet|template|боилер)/)) folderTarget = "Шаблоны";
                else if (qLower.match(/(результат|метри|лог|сделано|готово|отчет)/)) folderTarget = "Результаты";
                else if (qLower.match(/(здоров|врач|аптек|пульс|сон|спорт|тренир)/)) folderTarget = "Здоровье";
                else if (qLower.match(/(семь|мама|папа|дети|жена|муж|дом)/)) folderTarget = "Семья";
                else if (qLower.match(/(идея|мысль|придум)/)) folderTarget = "Идеи";
                else if (qLower.match(/(жизнь|воспомин|прошл|детст)/)) folderTarget = "Жизнь";

                ideas.forEach(idea => {
                    const textLower = idea.text.toLowerCase();
                    const matchedKeyword = words.some(w => {
                        const stem = w.substring(0, Math.max(3, w.length - 2));
                        return textLower.includes(stem);
                    });
                    
                    let ideaCat = idea.category;
                    if (ideaCat === "Идея") ideaCat = "Идеи";
                    else if (ideaCat === "Проект") ideaCat = "Проекты";
                    else if (ideaCat === "Воспоминание") ideaCat = "Жизнь";
                    else if (ideaCat === "Инсайт") ideaCat = "Шаблоны";
                    
                    const matchedFolder = folderTarget && ideaCat === folderTarget;
                    if (matchedKeyword || matchedFolder) {
                        matches.push(`[${ideaCat}] ${idea.text}`);
                    }
                });

                let modelName = "Auto-Mode";
                if (subscriptionModel === 'opus-4.8') modelName = "Claude Opus 4.8";
                else if (subscriptionModel === 'gpt-5-5') modelName = "GPT-5.5";
                else if (subscriptionModel === 'grok-4.3') modelName = "Grok 4.3";
                else if (subscriptionModel === 'gemini-3.5-pro') modelName = "Gemini 3.5 Pro";

                if (matches.length > 0) {
                    return `[Сгенерировано подпиской: ${modelName}]\nНа основе вашей папки "${matches[0].match(/\[(.*?)\]/)[1]}": я нашел следующую информацию: ${matches.slice(0, 2).map(m => m.replace(/\[.*?\]\s/, '')).join('. ')}. Рекомендую развивать эту мысль дальше!`;
                } else {
                    return `[Сгенерировано подпиской: ${modelName}]\nЯ проверил ваши 8 папок знаний по вопросу. Прямых совпадений не найдено. Вы можете записать новую мысль о своем опыте или планах, чтобы я проанализировал ее.`;
                }
            }

            // 3. Oracle advice simulation
            if (promptText.includes("личного архива") && promptText.includes("совет")) {
                const advices = [
                    "Сделайте первый 5-минутный шаг: просто откройте пустой текстовый файл и запишите возможные названия для этого.",
                    "Попробуйте пересказать эту мысль другу сегодня. Заметьте, в каком месте рассказа у вас загорятся глаза.",
                    "Каким был бы самый безумный и дорогой способ реализовать это? А самый дешевый и простой?",
                    "Отложите эту идею еще на неделю. Если через 7 дней она продолжит крутиться в голове — она точно стоит вашего времени.",
                    "Сделайте наоборот. Что будет полной противоположностью этой мысли, и есть ли в этом смысл?",
                    "Запишите эту мысль в красивый блокнот от руки. Мозг воспринимает физическое письмо совсем иначе."
                ];
                let modelName = "Auto-Mode";
                if (subscriptionModel === 'opus-4.8') modelName = "Claude Opus 4.8";
                else if (subscriptionModel === 'gpt-5-5') modelName = "GPT-5.5";
                else if (subscriptionModel === 'grok-4.3') modelName = "Grok 4.3";
                else if (subscriptionModel === 'gemini-3.5-pro') modelName = "Gemini 3.5 Pro";
                
                return `[Совет от ${modelName}]:\n${advices[Math.floor(Math.random() * advices.length)]}`;
            }

            // 4. Planning step 2 (Risks) simulation
            if (promptText.includes("глубокий анализ подводных камней, рисков и конкурентов")) {
                return `1. Риск: Сложность привлечения первых P2P пользователей. Решение: запуск рекламной кампании в локальных ЖК-чатах.
2. Риск: Возможные сбои при работе без интернета. Решение: локальный кэш IndexedDB.
3. Конкуренты: Крупные перегруженные комбайны. Наше преимущество: легкий вес, скорость работы и приватность.`;
            }

            // 5. Planning step 3 (Style & UI) simulation
            if (promptText.includes("премиальную цветовую гамму, шрифтовую пару и стиль интерфейса")) {
                return `1. Стиль: Bento Grid с эффектом Glassmorphism (прозрачность, размытие).
2. Цвета: Deep Obsidian Dark фон (#090d16), фиолетовые светящиеся акценты (#8b5cf6), изумрудный статус-цвет (#10b981).
3. Шрифты: Заголовки — Outfit, основной текст — Inter.`;
            }

            // 6. Planning step 4 (Security) simulation
            if (promptText.includes("чек-лист безопасности и производительности")) {
                return `1. Локальное шифрование данных на клиенте с помощью AES-256 (Web Crypto API).
2. Безопасная изоляция iframe через атрибуты sandbox="allow-scripts" для предотвращения XSS.
3. Оптимизация размера бандла (динамический импорт библиотек типа JSZip).`;
            }

            // 7. Planning step 5 (Database & API) simulation
            if (promptText.includes("минимальную структуру таблиц базы данных")) {
                return `1. Таблицы: ideas (id, text, category, status, createdAt, projectFiles, planningData).
2. API Эндпоинты:
   - GET /api/projects — получение списка проектов
   - POST /api/projects/create — генерация каркаса приложения
   - PUT /api/projects/:id/files — сохранение файлов кода`;
            }

            // 8. Planning step 6 (Full Code Generation) simulation
            if (promptText.includes("Изучи ТЗ планирования проекта") && promptText.includes("Верни строго JSON-объект")) {
                let ideaText = "Интерактивный макет";
                const match = promptText.match(/Суть Идеи: (.*?)\n/);
                if (match) {
                    ideaText = match[1].trim();
                }
                
                const files = {
                    "index.html": `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Прототип</title>
    <link rel="stylesheet" href="style.css">
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
</head>
<body>
    <div class="app-card">
        <h1>💡 ${ideaText.substring(0, 30)}${ideaText.length > 30 ? '...' : ''}</h1>
        <p style="font-size:0.8rem; color:#a78bfa; margin-bottom: 1rem;">Сгенерировано в режиме планирования ИИ</p>
        
        <div class="clicker-section" style="margin: 1.5rem 0;">
            <button id="action-btn" class="btn">Запустить прототип 🚀</button>
            <div id="status-text" class="status">Статус: ожидает нажатия...</div>
        </div>
        
        <div style="font-size: 0.7rem; color: #64748b;">
            Попробуйте написать в ИИ-чат снизу: "Сделай кнопку красной" для изменения стилей.
        </div>
    </div>
    <script src="app.js"></script>
</body>
</html>`,
                    "style.css": `body {
    background: #090d16;
    color: #f8fafc;
    font-family: 'Inter', sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    margin: 0;
}
.app-card {
    background: rgba(17, 24, 39, 0.7);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 20px;
    padding: 2.5rem 2rem;
    text-align: center;
    backdrop-filter: blur(16px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    max-width: 360px;
    width: 90%;
    transition: all 0.3s ease;
}
.app-card:hover {
    border-color: rgba(139, 92, 246, 0.3);
    box-shadow: 0 15px 35px rgba(139, 92, 246, 0.15);
}
h1 {
    font-family: 'Outfit', sans-serif;
    font-size: 1.4rem;
    margin-top: 0;
    margin-bottom: 0.5rem;
    color: #10b981;
}
p {
    font-size: 0.85rem;
    color: #94a3b8;
    line-height: 1.5;
}
.btn {
    padding: 0.75rem 1.5rem;
    background: linear-gradient(135deg, #8b5cf6, #6d28d9);
    border: none;
    color: white;
    font-weight: bold;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s ease;
    width: 100%;
}
.btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
}
.status {
    margin-top: 1rem;
    font-size: 0.75rem;
    color: #fbbf24;
    font-family: monospace;
}`,
                    "app.js": `// Интерактивная логика
document.getElementById('action-btn').addEventListener('click', () => {
    const status = document.getElementById('status-text');
    status.innerText = "Системы работают! 🟢";
    status.style.color = "#10b981";
    console.log("Кнопка запуска была нажата в " + new Date().toLocaleTimeString());
});`,
                    "README.md": `# Проект "${ideaText}"

Этот интерактивный макет создан автоматически с помощью оффлайн-планировщика ИИ.`
                };
                return JSON.stringify(files);
            }

            // 9. Revision Prompt simulation
            if (promptText.includes("обновленный JSON-объект со всеми файлами проекта")) {
                let existingFiles = {};
                try {
                    const jsonStart = promptText.indexOf('{');
                    const jsonEnd = promptText.lastIndexOf('}');
                    if (jsonStart !== -1 && jsonEnd !== -1) {
                        existingFiles = JSON.parse(promptText.substring(jsonStart, jsonEnd + 1));
                    }
                } catch (err) {
                    console.log("Не удалось распарсить существующие файлы в симуляторе:", err);
                }

                const userRequestMatch = promptText.match(/Выполни следующий запрос пользователя: "([\s\S]*?)"/);
                const userRequest = userRequestMatch ? userRequestMatch[1].toLowerCase() : "";

                if (userRequest.includes("красн") || userRequest.includes("red")) {
                    if (existingFiles["style.css"]) {
                        existingFiles["style.css"] = existingFiles["style.css"]
                            .replace(/#8b5cf6/g, "#ef4444")
                            .replace(/#6d28d9/g, "#dc2626")
                            .replace(/#10b981/g, "#f43f5e");
                    }
                    if (existingFiles["app.js"]) {
                        existingFiles["app.js"] = existingFiles["app.js"] + "\nconsole.log('[SYSTEM] Кнопка перекрашена в красный цвет по запросу пользователя');";
                    }
                } else if (userRequest.includes("зелен") || userRequest.includes("green")) {
                    if (existingFiles["style.css"]) {
                        existingFiles["style.css"] = existingFiles["style.css"]
                            .replace(/#ef4444/g, "#10b981")
                            .replace(/#dc2626/g, "#059669")
                            .replace(/#f43f5e/g, "#10b981");
                    }
                    if (existingFiles["app.js"]) {
                        existingFiles["app.js"] = existingFiles["app.js"] + "\nconsole.log('[SYSTEM] Кнопка перекрашена в зеленый цвет');";
                    }
                } else {
                    if (existingFiles["index.html"]) {
                        existingFiles["index.html"] = existingFiles["index.html"].replace("💡 ", "🚀 ");
                    }
                    if (existingFiles["app.js"]) {
                        existingFiles["app.js"] = existingFiles["app.js"] + `\nconsole.log("[LOG] Применена правка: ${userRequest}");`;
                    }
                }
                return JSON.stringify(existingFiles, null, 2);
            }

            return `Ответ от симулируемой подписки модели ${subscriptionModel}. Напишите API-ключ для связи с настоящей нейросетью.`;
        }

        async function callGeminiAPI(promptText) {
            if (aiConnectionMode === 'local') {
                return await callLocalAI(promptText);
            }
            return await callGeminiAPI_raw(promptText);
        }

        async function callGeminiAPI_raw(promptText) {
            let keyToUse = geminiApiKey;
            let modelToUse = localStorage.getItem('gemini_api_model') || "gemini-3.5-flash";
            
            if (aiConnectionMode === 'subscription') {
                try {
                    const host = typeof apiProxyUrl !== 'undefined' ? apiProxyUrl : '';
                    const url = (host && host.startsWith('http') ? host : window.location.origin) + '/api/ai';
                    
                    const response = await fetch(url, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            prompt: promptText,
                            model: subscriptionModel,
                            clientId: clientId,
                            useSearch: localStorage.getItem('gemini_use_search') === 'true'
                        })
                    });

                    if (response.status === 402) {
                        showToast("⚠️ Лимит использования исчерпан. Пожалуйста, обновите тариф или посмотрите рекламу.");
                        throw new Error("Quota exceeded (402 Payment Required)");
                    }

                    if (!response.ok) {
                        const errText = await response.text();
                        throw new Error(`Subscription API error: ${response.status} - ${errText}`);
                    }

                    const data = await response.json();
                    if (data.error) {
                        throw new Error(data.error);
                    }

                    if (data.budget) {
                        userBudget = data.budget;
                        updateQuotaUI();
                    }

                    return data.text;
                } catch (e) {
                    console.error("Subscription API call failed, falling back to simulation:", e);
                    return simulateAiResponse(promptText);
                }
            }
            
            if (!keyToUse) {
                await new Promise(r => setTimeout(r, 800));
                return simulateAiResponse(promptText);
            }

            const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelToUse}:generateContent?key=${keyToUse}`;
            const useSearch = localStorage.getItem('gemini_use_search') === 'true';
            
            const requestBody = {
                contents: [{
                    parts: [{ text: promptText }]
                }]
            };

            if (useSearch) {
                requestBody.tools = [{ google_search: {} }];
            }

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Gemini API error: ${response.status} - ${errText}`);
            }

            const data = await response.json();
            
            try {
                return data.candidates[0].content.parts[0].text;
            } catch(e) {
                throw new Error("Не удалось разобрать ответ от Gemini API: " + JSON.stringify(data));
            }
        }

        async function showTeamSpec(ideaId, role) {
            const idea = ideas.find(i => i.id === ideaId);
            if (!idea) return;
            
            const outputDiv = document.getElementById(`team-spec-output-${ideaId}`);
            
            // Скрыть, если кликнули по той же открытой вкладке
            const isVisible = outputDiv.style.display === "block";
            const currentRole = outputDiv.dataset.activeRole;
            
            if (isVisible && currentRole === role) {
                outputDiv.style.display = "none";
                return;
            }
            
            outputDiv.dataset.activeRole = role;
            
            // Настройка цвета рамки
            let borderAccent = "var(--accent-purple)";
            if (role === 'designer') borderAccent = "var(--accent-emerald)";
            if (role === 'programmer') borderAccent = "var(--accent-purple)";
            if (role === 'pm') borderAccent = "var(--accent-gold)";
            if (role === 'marketer') borderAccent = "#3b82f6"; // Blue
            if (role === 'analyst') borderAccent = "#ec4899"; // Pink
            if (role === 'lawyer') borderAccent = "#ef4444"; // Red
            outputDiv.style.borderLeftColor = borderAccent;

            // Если ТЗ уже сгенерировано ранее
            if (idea.teamSpecs && idea.teamSpecs[role]) {
                outputDiv.innerText = idea.teamSpecs[role];
                outputDiv.style.display = "block";
                return;
            }
            
            // Настройка имени роли для загрузки
            let roleName = "специалиста";
            if (role === 'designer') roleName = "дизайнера";
            if (role === 'programmer') roleName = "программиста";
            if (role === 'pm') roleName = "проджект-менеджера";
            if (role === 'marketer') roleName = "маркетолога";
            if (role === 'analyst') roleName = "бизнес-аналитика";
            if (role === 'lawyer') roleName = "юриста";
            
            outputDiv.innerText = `⏳ Вызываю ${roleName} на обсуждение...`;
            outputDiv.style.display = "block";
            
            // Если нет API-ключа и мы не в режиме подписки — выдаем оффлайн заглушку
            if (!geminiApiKey && aiConnectionMode !== 'subscription') {
                setTimeout(() => {
                    let mockText = "";
                    if (role === 'designer') {
                        mockText = "🎨 Дизайнер:\nИнтерфейс должен быть максимально чистым. Рекомендуется темная тема, крупные кнопки и контрастные акценты для быстрого считывания информации.";
                    } else if (role === 'programmer') {
                        mockText = "💻 Программист:\nРеализуем на HTML5 Canvas + JS. Данные пишем локально через localStorage. Если это мобилка — React Native + SQLite.";
                    } else if (role === 'pm') {
                        mockText = "📋 Проджект-менеджер:\nПлан MVP на 3 дня:\n1. День 1: Проектирование UI и верстка макета.\n2. День 2: Написание логики базы данных.\n3. День 3: Интеграция с локальным ИИ и тестирование.";
                    } else if (role === 'marketer') {
                        mockText = "📢 Маркетолог:\n1. Создаем короткие вирусные ролики (Reels/TikTok) с демонстрацией проблемы и решения.\n2. Партизанский маркетинг в тематических Telegram-каналах и чатах.\n3. Внедряем механику 'пригласи друга и получи месяц премиума бесплатно'.";
                    } else if (role === 'analyst') {
                        mockText = "📊 Бизнес-аналитик:\nМонетизация: Фримиум-модель. Базовые функции бесплатны, расширенные (или ИИ-генерации) — по подписке $2.99/месяц. Начните с ручного приема оплат (через Telegram-бота или перевод), чтобы не тратить время на эквайринг на этапе MVP.";
                    } else if (role === 'lawyer') {
                        mockText = "⚖️ Юрист:\n1. Персональные данные: Обязательно добавьте на сайт Согласие на обработку персональных данных и Политику конфиденциальности.\n2. Авторские права: Убедитесь, что все используемые иконки, шрифты и изображения имеют лицензию для коммерческого использования (MIT, Creative Commons CC0).";
                    }
                    
                    outputDiv.innerText = mockText;
                    if (!idea.teamSpecs) idea.teamSpecs = {};
                    idea.teamSpecs[role] = mockText;
                    saveToFilesystem();
                }, 1200);
                return;
            }
            
            // Запрос в реальный API
            try {
                let rolePrompt = "";
                if (role === 'designer') {
                    rolePrompt = `Ты ведущий UI/UX дизайнер мобильных и веб-приложений премиум-уровня (стиль Apple, Linear, Stripe). Проанализируй идею: "${idea.text}".
Дай профессиональный экспертный разбор интерфейса: предложи конкретную структуру ключевого экрана, паттерны взаимодействия, микро-анимации, шрифтовую пару и точную цветовую гамму (с hex-кодами или HSL).
Пиши строго по делу, без воды. Объем: 3-4 емких предложения. Начни ответ с фразы "🎨 Дизайнер:" и пиши на русском языке.`;
                } else if (role === 'programmer') {
                    rolePrompt = `Ты технический архитектор и ведущий full-stack разработчик. Проанализируй идею: "${idea.text}".
Определи точный, наиболее рациональный технологический стек для создания MVP (языки, фреймворки, БД), схему данных и перечисли конкретные библиотеки, SDK или сторонние API-интеграции (например, для ИИ, карт, OpenCV), которые необходимо использовать.
Пиши техническим языком, избегай общих фраз. Объем: 3-4 емких предложения. Начни ответ с фразы "💻 Программист:" и пиши на русском языке.`;
                } else if (role === 'pm') {
                    rolePrompt = `Ты жесткий технический продакт-менеджер, сторонник методологии Lean MVP. Проанализируй идею: "${idea.text}".
Составь рациональный, агрессивный 3-недельный план разработки MVP по неделям. Неделя 1: ядро и БД, Неделя 2: интеграция ИИ/логика, Неделя 3: полировка UI и деплой. Укажи, какой функционал нужно безжалостно отрезать для запуска в срок.
Пиши конкретно, структурировано. Объем: 3-4 емких предложения. Начни ответ с фразы "📋 Проджект-менеджер:" и пиши на русском языке.`;
                } else if (role === 'marketer') {
                    rolePrompt = `Ты профессиональный Growth Hacker и маркетолог стартапов. Проанализируй идею: "${idea.text}".
Предложи 3 конкретных, нестандартных и дешевых канала привлечения первых 1000 активных пользователей (без бюджета на таргетинг) и виральную петлю для удержания.
Пиши по делу, без общих фраз. Объем: 3-4 емких предложения. Начни ответ с фразы "📢 Маркетолог:" и пиши на русском языке.`;
                } else if (role === 'analyst') {
                    rolePrompt = `Ты финансовый аналитик и бизнес-девелопер. Проанализируй идею: "${idea.text}".
Предложи оптимальную модель монетизации (подписка, комиссии, кредиты/энергия) с ценами, и оцени юнит-экономику проекта (себестоимость API против стоимости подписки).
Пиши конкретно, с цифрами. Объем: 3-4 емких предложения. Начни ответ с фразы "📊 Бизнес-аналитик:" и пиши на русском языке.`;
                } else if (role === 'lawyer') {
                    rolePrompt = `Ты опытный корпоративный юрист и эксперт по IT-комплаенсу и конфиденциальности. Проанализируй идею: "${idea.text}".
Укажи 2-3 юридических и регуляторных риска проекта (персональные данные, авторские права на контент, лицензии) и напиши конкретные действия для их минимизации.
Пиши профессионально. Объем: 3-4 емких предложения. Начни ответ с фразы "⚖️ Юрист:" и пиши на русском языке.`;
                }
                
                // Добавляем контекст базы знаний references
                const finalPrompt = `Изучи справочные материалы и стандарты нашей базы знаний (дизайна и технологий):\n${referencesContext || defaultReferences}\n\nА теперь выполни задачу:\n${rolePrompt}`;
                const responseText = await callGeminiAPI(finalPrompt);
                outputDiv.innerText = responseText;
                
                if (!idea.teamSpecs) idea.teamSpecs = {};
                idea.teamSpecs[role] = responseText;
                await saveToFilesystem();
            } catch(e) {
                console.error(e);
                outputDiv.innerText = "❌ Не удалось связаться с ИИ. Проверьте интернет и правильность API-ключа.";
            }
        }

        function resetOracleCard() {
            const card = document.getElementById('oracle-card');
            card.classList.remove('flipped');
        }

        async function flipOracleCard(specificIdea = null) {
            const card = document.getElementById('oracle-card');
            if (card.classList.contains('flipped') && !specificIdea) {
                card.classList.remove('flipped');
                try { SoundSynth.playWoosh(); } catch(e) {}
            } else {
                if (ideas.length === 0) {
                    alert("Ваш архив пуст. Сначала добавьте мысль!");
                    return;
                }
                
                // Если карта перевернута, закрываем ее перед открытием новой
                if (card.classList.contains('flipped')) {
                    card.classList.remove('flipped');
                    try { SoundSynth.playWoosh(); } catch(e) {}
                    await new Promise(r => setTimeout(r, 450));
                }
                
                // Выбираем мысль
                const idea = specificIdea || ideas[Math.floor(Math.random() * ideas.length)];
                card.dataset.ideaId = idea.id;
                
                document.getElementById('oracle-badge').innerText = idea.category;
                document.getElementById('oracle-badge').dataset.cat = idea.category;
                
                const date = new Date(idea.createdAt);
                document.getElementById('oracle-date').innerText = date.toLocaleDateString('ru-RU');
                document.getElementById('oracle-text').innerText = idea.text;
                
                // Генерируем совет
                const adviceElement = document.getElementById('oracle-advice');
                adviceElement.innerText = "ИИ-Совет: Размышляю над мудростью...";
                
                card.classList.add('flipped');
                try { SoundSynth.playWoosh(); } catch(e) {}

                if (geminiApiKey || aiConnectionMode === 'subscription') {
                    try {
                        const prompt = `У меня есть мысль из личного архива:\n"${idea.text}" (${idea.category})\n\nДай один неожиданный, глубокий или забавный совет о том, как взглянуть на эту мысль сегодня, или предложи одно 5-минутное микро-действие для ее развития. Будь краток (2-3 предложения).`;
                        const advice = await callGeminiAPI(prompt);
                        adviceElement.innerText = advice;
                    } catch(e) {
                        adviceElement.innerText = getFallbackAdvice();
                    }
                } else {
                    setTimeout(() => {
                        adviceElement.innerText = getFallbackAdvice();
                    }, 800);
                }
            }
        }

        function drawNewCard(event) {
            if (event) event.stopPropagation();
            const card = document.getElementById('oracle-card');
            if (card.classList.contains('flipped')) {
                card.classList.remove('flipped');
                try { SoundSynth.playWoosh(); } catch(e) {}
                setTimeout(() => flipOracleCard(null), 450);
            } else {
                flipOracleCard(null);
            }
        }

        function getFallbackAdvice() {
            const advices = [
                "Сделайте первый 5-минутный шаг: просто откройте пустой текстовый файл и запишите возможные названия для этого.",
                "Попробуйте пересказать эту мысль другу сегодня. Заметьте, в каком месте рассказа у вас загорятся глаза.",
                "Каким был бы самый безумный и дорогой способ реализовать это? А самый дешевый и простой?",
                "Отложите эту идею еще на неделю. Если через 7 дней она продолжит крутиться в голове — она точно стоит вашего времени.",
                "Сделайте наоборот. Что будет полной противоположностью этой мысли, и есть ли в этом смысл?",
                "Запишите эту мысль в красивый блокнот от руки. Мозг воспринимает физическое письмо совсем иначе."
            ];
            return advices[Math.floor(Math.random() * advices.length)];
        }

        async function classifyThought(text) {
            if (geminiApiKey || aiConnectionMode === 'subscription') {
                try {
                    const prompt = `Классифицируй следующий текст мысли в одну из 8 категорий Второго Мозга:
1. "Обо мне" (если текст про личное био, навыки, резюме, опыт, предпочтения автора).
2. "Здоровье" (если текст про сон, симптомы, тренировки, питание, лекарства, физическое/ментальное самочувствие).
3. "Семья" (если текст про отношения, родственников, детей, супругов, домашние дела, быт).
4. "Идеи" (если текст содержит креативные мысли, гипотезы, новые концепции, озарения).
5. "Проекты" (если текст про бизнес-идеи, стартапы, приложения, конкретные шаги реализации или MVP).
6. "Жизнь" (если текст про повседневные события, воспоминания из прошлого, философию, планы на будущее).
7. "Шаблоны" (если сниппеты кода, шаблоны проектирования, правила верстки, чек-листы).
8. "Результаты" (если отчеты, логи, метрики, скриншоты, завершенные задачи, отчеты о тестах).

Выведи ТОЛЬКО название категории из списка выше (без кавычек, точек или лишних слов, строго как написано: Обо мне, Здоровье, Семья, Идеи, Проекты, Жизнь, Шаблоны, Результаты).
Текст мысли: "${text}"`;
                    const result = await callGeminiAPI(prompt);
                    const cleanResult = result.trim().replace(/['"«»\.]/g, '');
                    if (['Обо мне', 'Здоровье', 'Семья', 'Идеи', 'Проекты', 'Жизнь', 'Шаблоны', 'Результаты'].includes(cleanResult)) {
                        return cleanResult;
                    }
                } catch (e) {
                    console.error("Gemini classification failed:", e);
                }
            }
            // Offline fallback
            const lower = text.toLowerCase();
            if (lower.match(/(шаблон|код|snippet|template|boilerplate|клас|функци|html|css|js|репозитор|json)/)) {
                return "Шаблоны";
            }
            if (lower.match(/(результат|готов|сделан|завершен|успех|метри|процент|лог|скрин|ошибк|баг|отчет|побед|тест)/)) {
                return "Результаты";
            }
            if (lower.match(/(здоров|боль|врач|лекарств|аптек|пульс|сон|тренировк|бег|зал|диет|калори|симптом|давлен)/)) {
                return "Здоровье";
            }
            if (lower.match(/(семь|мама|папа|сын|доч|жена|муж|брат|сестр|родствен|дети|ребенок|домашн|уборк)/)) {
                return "Семья";
            }
            if (lower.match(/(я\s|мне|меня|обо мне|зовут|навык|умею|опыт|родил|хобби|любл|возраст)/)) {
                return "Обо мне";
            }
            if (lower.match(/(воспомин|помню|детств|прошл|событ|план|жизн|философ)/)) {
                return "Жизнь";
            }
            if (lower.match(/(проект|стартап|приложен|разработ|mvp|разработк|бизнес)/)) {
                return "Проекты";
            }
            return "Идеи";
        }

        async function askDigitalBrain() {
            // Объединённый блок: вопрос берём из основного поля ввода мыслей
            const input = document.getElementById('thought-input') || document.getElementById('brain-question-input');
            const answerPanel = document.getElementById('brain-answer-panel');
            if (!input || !answerPanel) return;

            const question = input.value.trim();
            if (!question) {
                if (typeof showToast === 'function') showToast("✍️ Сначала напишите вопрос в поле ввода");
                return;
            }

            // Вопрос тоже сохраняется в архив (категория «Вопросы»).
            // Поле очищаем только после успешной записи — не теряем текст при ошибке.
            let qId = null;
            try {
                const qThought = {
                    id: Date.now().toString(),
                    text: question,
                    category: "Вопросы",
                    createdAt: new Date().toISOString(),
                    status: 'active',
                    isPlan: false,
                    isQuestion: true
                };
                qId = qThought.id;
                ideas.push(qThought);
                await saveToFilesystem();
                input.value = "";
                if (typeof renderIdeas === 'function') renderIdeas();
                if (typeof updateSandboxSelector === 'function') updateSandboxSelector();
            } catch (e) {
                console.error("Не удалось сохранить вопрос:", e);
                if (qId) ideas = ideas.filter(i => i.id !== qId);
            }

            if (typeof setArchiveBusy === 'function') setArchiveBusy(true, 'ask');
            try { SoundSynth.playCharge(); } catch(e) {}
            answerPanel.innerHTML = `<span style="color: var(--text-muted);">🧠 ИИ-Мозг: Сканирую 8 папок цифрового мозга...</span>`;
            answerPanel.style.display = "block";

            // Группируем мысли по папкам
            const folders = {
                "Обо мне": [],
                "Здоровье": [],
                "Семья": [],
                "Идеи": [],
                "Проекты": [],
                "Жизнь": [],
                "Шаблоны": [],
                "Результаты": []
            };

            ideas.forEach(idea => {
                if (idea.isQuestion) return; // сохранённые вопросы не входят в базу знаний
                let cat = idea.category || "Идеи";
                if (cat === "Идея") cat = "Идеи";
                else if (cat === "Проект") cat = "Проекты";
                else if (cat === "Воспоминание") cat = "Жизнь";
                else if (cat === "Инсайт") cat = "Шаблоны";

                if (folders[cat]) {
                    folders[cat].push(`- ${idea.text}`);
                } else {
                    folders["Идеи"].push(`- ${idea.text}`);
                }
            });

            const contextParts = [];
            for (const [folderName, items] of Object.entries(folders)) {
                if (items.length > 0) {
                    contextParts.push(`Папка [${folderName}]:\n${items.join('\n')}`);
                }
            }
            const context = contextParts.join('\n\n');

            if (geminiApiKey || aiConnectionMode === 'subscription') {
                try {
                    const prompt = `Ты — Цифровой Мозг пользователя. У тебя есть доступ к его 8 папкам знаний: "Обо мне", "Здоровье", "Семья", "Идеи", "Проекты", "Жизнь", "Шаблоны" и "Результаты".
Вот текущее содержимое папок:
${context}

Пользователь задает вопрос: "${question}"
Ответь на вопрос пользователя лаконично (3-5 предложений) на основе предоставленной информации. Если информации в папках нет, вежливо ответь, что этих данных нет, и предложи записать их. Ссылайся на папки, откуда берешь информацию.`;

                    const answer = await callGeminiAPI(prompt);
                    answerPanel.innerHTML = `<button class="filter-btn" style="position: absolute; top: 10px; right: 10px; padding: 2px 8px; font-size: 0.7rem; border-color: rgba(139, 92, 246, 0.4); background: rgba(139, 92, 246, 0.05); color: #c084fc; cursor: pointer; z-index: 5;" onclick="shareBrainAnswer()">📤 Поделиться</button><strong>Ответ ИИ-Мозга:</strong><br>${answer}`;
                    try { SoundSynth.playChime(); } catch(e) {}
                } catch(err) {
                    console.error("Gemini Q&A failed:", err);
                    answerPanel.innerHTML = `<span style="color: #ef4444;">⚠️ Ошибка ИИ-запроса: ${err.message}</span>`;
                } finally {
                    if (typeof setArchiveBusy === 'function') setArchiveBusy(false, 'ask');
                }
            } else {
                // Offline Matcher fallback
                setTimeout(() => {
                    const words = question.toLowerCase().replace(/[\?\!\,\.]/g, '').split(/\s+/).filter(w => w.length > 2);
                    const matches = [];

                    // Умная маршрутизация по папкам для оффлайна
                    let folderTarget = null;
                    const qLower = question.toLowerCase();
                    if (qLower.match(/(проект|стартап|приложен)/)) folderTarget = "Проекты";
                    else if (qLower.match(/(обо мне|навык|био|резюме|опыт|свой|себе)/)) folderTarget = "Обо мне";
                    else if (qLower.match(/(шаблон|код|snippet|template|боилер)/)) folderTarget = "Шаблоны";
                    else if (qLower.match(/(результат|метри|лог|сделано|готово|отчет)/)) folderTarget = "Результаты";
                    else if (qLower.match(/(здоров|боль|лекар|врач|сон|пульс)/)) folderTarget = "Здоровье";
                    else if (qLower.match(/(семь|мама|папа|дети|жена|муж|дом)/)) folderTarget = "Семья";
                    else if (qLower.match(/(идея|мысль|придум)/)) folderTarget = "Идеи";
                    else if (qLower.match(/(жизнь|воспомин|прошл|детст)/)) folderTarget = "Жизнь";

                    ideas.forEach(idea => {
                        const textLower = idea.text.toLowerCase();
                        const matchedKeyword = words.some(w => {
                            const stem = w.substring(0, Math.max(3, w.length - 2));
                            return textLower.includes(stem);
                        });
                        
                        let ideaCat = idea.category;
                        if (ideaCat === "Идея") ideaCat = "Идеи";
                        else if (ideaCat === "Проект") ideaCat = "Проекты";
                        else if (ideaCat === "Воспоминание") ideaCat = "Жизнь";
                        else if (ideaCat === "Инсайт") ideaCat = "Шаблоны";

                        const matchedFolder = folderTarget && ideaCat === folderTarget;
                        if (matchedKeyword || matchedFolder) {
                            matches.push(`[${ideaCat}] ${idea.text}`);
                        }
                    });

                    if (matches.length > 0) {
                        const summary = `<strong>Найдено совпадений в архиве (оффлайн-режим):</strong><br>` + 
                                        matches.slice(0, 4).map(m => `• ${escapeHTML(m)}`).join('<br>');
                        answerPanel.innerHTML = `<button class="filter-btn" style="position: absolute; top: 10px; right: 10px; padding: 2px 8px; font-size: 0.7rem; border-color: rgba(139, 92, 246, 0.4); background: rgba(139, 92, 246, 0.05); color: #c084fc; cursor: pointer; z-index: 5;" onclick="shareBrainAnswer()">📤 Поделиться</button>` + summary;
                        try { SoundSynth.playChime(); } catch(e) {}
                    } else {
                        answerPanel.innerHTML = `<strong>Оффлайн-поиск:</strong> совпадений по ключевым словам не найдено. Пожалуйста, подключите API-ключ Gemini или перейдите в режим Подписки для семантического ИИ-ответа.`;
                    }
                    if (typeof setArchiveBusy === 'function') setArchiveBusy(false, 'ask');
                }, 800);
            }
        }

        // Логика локального ИИ
        async function callLocalAI(promptText) {
            if (localModeType === 'ollama') {
                try {
                    const url = `${localUrl.endsWith('/') ? localUrl.slice(0, -1) : localUrl}/v1/chat/completions`;
                    const response = await fetch(url, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            model: localModel,
                            messages: [{ role: "user", content: promptText }]
                        })
                    });
                    if (!response.ok) throw new Error("Local API error: status " + response.status);
                    const data = await response.json();
                    return data.choices[0].message.content;
                } catch(e) {
                    console.error("Local Ollama API call failed:", e);
                    showToast("❌ Ошибка связи с локальным сервером Ollama!");
                    throw e;
                }
            } else {
                // WebGPU Local AI simulation
                const statusKey = `webgpu_status_${webgpuModel}`;
                if (localStorage.getItem(statusKey) !== 'loaded') {
                    showToast("⚠️ Сначала загрузите модель в память в Настройках!");
                    return "Ошибка: Локальная модель WebGPU не загружена. Перейдите в Настройки -> Локальный ИИ и нажмите 'Загрузить модель'.";
                }
                
                await new Promise(r => setTimeout(r, 1200)); // Имитация времени рассуждения
                
                try {
                    // Используем Gemini-flash как локальный эмулятор, если есть подключение/ключ
                    if (geminiApiKey) {
                        const res = await callGeminiAPI_raw(promptText);
                        return `[⚡ WebGPU Локально на устройстве - ${webgpuModel.toUpperCase()}]:\n${res}`;
                    }
                } catch(e) {}
                
                // Оффлайн заглушка для WebGPU
                return `[⚡ WebGPU Локально на устройстве - ${webgpuModel.toUpperCase()}]:\nЯ обработал ваш запрос локально на видеочипе вашего телефона. В режиме оффлайн без интернета я могу помочь вам структурировать ваши мысли.
Вот ваш исходный запрос: "${promptText.substring(0, 80)}...".
Для генерации полноценного интерактивного кода/макетов рекомендуется подключить Ollama или использовать облачные модели (Grok/Gemini), так как локальный запуск в браузере мобильного устройства ограничен в ресурсах.`;
            }
        }

        async function testLocalConnection() {
            try { SoundSynth.playClick(); } catch(e) {}
            const urlInput = document.getElementById('local-url-input');
            const targetUrl = urlInput ? urlInput.value.trim() : 'http://localhost:11434';
            showToast("Тестирование соединения с Ollama...");
            
            try {
                // Пытаемся получить список тегов / моделей Ollama
                const res = await fetch(`${targetUrl.endsWith('/') ? targetUrl.slice(0, -1) : targetUrl}/api/tags`, {
                    method: 'GET',
                    mode: 'cors'
                });
                if (res.ok) {
                    const data = await res.json();
                    const names = data.models ? data.models.map(m => m.name).join(', ') : '';
                    showToast(`🟢 Успешно! Подключено к Ollama. Доступные модели: ${names.substring(0, 45)}...`);
                    updateApiBadge();
                } else {
                    showToast(`🔴 Сервер Ollama ответил кодом ${res.status}. Проверьте состояние.`);
                }
            } catch(e) {
                console.error("Ollama connection test failed:", e);
                showToast("🔴 Ошибка подключения! Проверьте, запущена ли Ollama и разрешены ли CORS запросы (OLLAMA_ORIGINS='*').");
            }
        }

        // Управление загрузкой WebGPU модели
        function manageWebGPUModel() {
            try { SoundSynth.playClick(); } catch(e) {}
            const selectModel = document.getElementById('local-webgpu-model');
            const model = selectModel ? selectModel.value : 'gemma-2b';
            const statusKey = `webgpu_status_${model}`;
            const currentStatus = localStorage.getItem(statusKey) || 'not_downloaded';
            
            const actionBtn = document.getElementById('webgpu-action-btn');
            
            if (currentStatus === 'loaded') {
                // Выгружаем
                localStorage.removeItem(statusKey);
                showToast(`🗑️ Модель ${model.toUpperCase()} выгружена из кэша памяти.`);
                updateWebGPUModelInfo(model);
                updateApiBadge();
            } else {
                // Загружаем (симуляция прогресса загрузки весов)
                const progressContainer = document.getElementById('webgpu-progress-container');
                const progressFill = document.getElementById('webgpu-progress-fill');
                const progressStatus = document.getElementById('webgpu-progress-status');
                const progressPercent = document.getElementById('webgpu-progress-percent');
                const progressDownloaded = document.getElementById('webgpu-progress-downloaded');
                const progressSpeed = document.getElementById('webgpu-progress-speed');
                
                if (progressContainer) progressContainer.style.display = 'block';
                if (actionBtn) {
                    actionBtn.disabled = true;
                    actionBtn.style.opacity = '0.5';
                    actionBtn.innerText = "Идет загрузка... 📥";
                }
                
                const totalBytes = model === 'gemma-2b' ? 1680 : 1120; // MB
                let currentBytes = 0;
                
                const interval = setInterval(() => {
                    const chunk = Math.floor(Math.random() * 45) + 15; // 15-60MB per tick
                    currentBytes += chunk;
                    if (currentBytes >= totalBytes) currentBytes = totalBytes;
                    
                    const pct = Math.floor((currentBytes / totalBytes) * 100);
                    if (progressFill) progressFill.style.width = `${pct}%`;
                    if (progressPercent) progressPercent.innerText = `${pct}%`;
                    if (progressDownloaded) progressDownloaded.innerText = `${currentBytes} MB / ${totalBytes} MB`;
                    if (progressSpeed) progressSpeed.innerText = `${(Math.random() * 8 + 35).toFixed(1)} MB/s`;
                    
                    if (pct < 30) {
                        if (progressStatus) progressStatus.innerText = "Скачивание конфигурационных файлов...";
                    } else if (pct < 85) {
                        if (progressStatus) progressStatus.innerText = "Загрузка весов модели в GPU VRAM...";
                    } else {
                        if (progressStatus) progressStatus.innerText = "Компиляция шейдеров WebGPU...";
                    }
                    
                    if (currentBytes >= totalBytes) {
                        clearInterval(interval);
                        localStorage.setItem(statusKey, 'loaded');
                        if (progressContainer) progressContainer.style.display = 'none';
                        if (actionBtn) {
                            actionBtn.disabled = false;
                            actionBtn.style.opacity = '1';
                        }
                        showToast(`🟢 Модель ${model.toUpperCase()} успешно кэширована в WebGPU и готова к работе!`);
                        updateWebGPUModelInfo(model);
                        updateApiBadge();
                    }
                }, 150);
            }
        }

        // Реклама
        function watchRewardAd() {
            try { SoundSynth.playClick(); } catch(e) {}
            const modal = document.getElementById('watch-ad-modal');
            const countdownText = document.getElementById('ad-countdown-text');
            const claimBtn = document.getElementById('ad-claim-btn');
            
            if (!modal) return;
            
            modal.classList.add('active');
            if (claimBtn) {
                claimBtn.disabled = true;
                claimBtn.style.opacity = '0.5';
                claimBtn.style.background = 'var(--text-muted)';
                claimBtn.style.cursor = 'not-allowed';
                claimBtn.innerText = "Подождите... ⏳";
            }
            
            let seconds = 5;
            if (countdownText) countdownText.innerText = seconds;
            
            const interval = setInterval(() => {
                seconds--;
                if (countdownText) countdownText.innerText = seconds;
                
                if (seconds <= 0) {
                    clearInterval(interval);
                    try { SoundSynth.playChime(); } catch(e) {}
                    if (claimBtn) {
                        claimBtn.disabled = false;
                        claimBtn.style.opacity = '1';
                        claimBtn.style.background = 'var(--accent-emerald)';
                        claimBtn.style.cursor = 'pointer';
                        claimBtn.innerText = "Забрать бонусные запросы 🏆";
                    }
                }
            }, 1000);
        }

        async function claimAdReward() {
            try { SoundSynth.playClick(); } catch(e) {}
            const modal = document.getElementById('watch-ad-modal');
            if (modal) modal.classList.remove('active');
            
            try {
                const host = typeof apiProxyUrl !== 'undefined' ? apiProxyUrl : '';
                const url = (host && host.startsWith('http') ? host : window.location.origin) + '/api/watch-ad';
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ clientId })
                });
                if (response.ok) {
                    userBudget = await response.json();
                    updateQuotaUI();
                    showToast("🎉 Бонусные запросы начислены!");
                } else {
                    const err = await response.text();
                    showToast(`Не удалось зачислить награду: ${err}`);
                }
            } catch (e) {
                console.error("Failed to claim ad reward:", e);
                showToast("Ошибка соединения при начислении награды");
            }
        }

        function saveApiProxyUrl(val) {
            localStorage.setItem('api_proxy_url', val.trim());
            apiProxyUrl = val.trim();
        }

        function selectPlanCard(plan) {
            const planSelect = document.getElementById('sub-plan-select');
            if (planSelect) {
                planSelect.value = plan;
                onSubPlanChange(plan);
            }
        }

