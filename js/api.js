// Работа с ИИ Gemini и Оракулом
        let aiConnectionMode = localStorage.getItem('ai_connection_mode') || 'subscription';
        let subscriptionModel = localStorage.getItem('subscription_model') || 'auto';
        let subscriptionUsage = parseInt(localStorage.getItem('subscription_usage') || '0', 10);

        function updateQuotaUI() {
            const limitMap = {
                'auto': 50,
                'claude-5-fable': 40,
                'gpt-5-5': 60,
                'gemini-3-5-pro': 80,
                'grok-4-3': 30
            };
            const limit = limitMap[subscriptionModel] || 40;
            const usedSpan = document.getElementById('sub-quota-text');
            const barFill = document.getElementById('sub-quota-bar-fill');
            if (usedSpan && barFill) {
                usedSpan.innerText = `${subscriptionUsage} / ${limit}`;
                const pct = Math.min(100, (subscriptionUsage / limit) * 100);
                barFill.style.width = `${pct}%`;
                if (pct >= 90) {
                    barFill.style.background = 'var(--accent-rose)';
                } else {
                    barFill.style.background = 'linear-gradient(90deg, var(--accent-emerald) 0%, var(--accent-purple) 100%)';
                }
            }
        }

        function setAiConnectionMode(mode) {
            aiConnectionMode = mode;
            localStorage.setItem('ai_connection_mode', mode);
            
            const btnSub = document.getElementById('api-mode-btn-sub');
            const btnCustom = document.getElementById('api-mode-btn-custom');
            const blockSub = document.getElementById('api-block-subscription');
            const blockCustom = document.getElementById('api-block-custom');
            
            if (mode === 'subscription') {
                if (btnSub) btnSub.classList.add('active');
                if (btnCustom) btnCustom.classList.remove('active');
                if (blockSub) blockSub.style.display = 'block';
                if (blockCustom) blockCustom.style.display = 'none';
            } else {
                if (btnSub) btnSub.classList.remove('active');
                if (btnCustom) btnCustom.classList.add('active');
                if (blockSub) blockSub.style.display = 'none';
                if (blockCustom) blockCustom.style.display = 'block';
            }
            
            updateApiBadge();
            updateQuotaUI();
        }

        function onSubModelChange(model) {
            subscriptionModel = model;
            localStorage.setItem('subscription_model', model);
            updateQuotaUI();
        }

        function incrementSubscriptionUsage() {
            if (aiConnectionMode === 'subscription') {
                subscriptionUsage++;
                localStorage.setItem('subscription_usage', subscriptionUsage);
                updateQuotaUI();
            }
        }

        function updateApiBadge() {
            const badge = document.getElementById('api-status-badge');
            if (!badge) return;
            if (aiConnectionMode === 'subscription') {
                badge.innerText = "Подписка ✨";
                badge.style.color = "var(--accent-emerald)";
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
            } else {
                const subModel = document.getElementById('sub-model-select').value;
                subscriptionModel = subModel;
                localStorage.setItem('subscription_model', subModel);
            }
            
            const useSearch = document.getElementById('search-enable-check').checked;
            localStorage.setItem('gemini_use_search', useSearch);
            
            updateApiBadge();
            updateQuotaUI();
            alert("Настройки ИИ успешно сохранены!");
        }

        function simulateAiResponse(promptText) {
            const lower = promptText.toLowerCase();
            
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
                if (subscriptionModel === 'claude-5-fable') modelName = "Claude Fable 5";
                else if (subscriptionModel === 'gpt-5-5') modelName = "GPT-5.5";
                else if (subscriptionModel === 'grok-4-3') modelName = "Grok 4.3";
                else if (subscriptionModel === 'gemini-3-5-pro') modelName = "Gemini 3.5 Pro";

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
                if (subscriptionModel === 'claude-5-fable') modelName = "Claude Fable 5";
                else if (subscriptionModel === 'gpt-5-5') modelName = "GPT-5.5";
                else if (subscriptionModel === 'grok-4-3') modelName = "Grok 4.3";
                else if (subscriptionModel === 'gemini-3-5-pro') modelName = "Gemini 3.5 Pro";
                
                return `[Совет от ${modelName}]:\n${advices[Math.floor(Math.random() * advices.length)]}`;
            }

            return `Ответ от симулируемой подписки модели ${subscriptionModel}. Напишите API-ключ для связи с настоящей нейросетью.`;
        }

        async function callGeminiAPI(promptText) {
            let keyToUse = geminiApiKey;
            let modelToUse = localStorage.getItem('gemini_api_model') || "gemini-3.5-flash";
            
            if (aiConnectionMode === 'subscription') {
                incrementSubscriptionUsage();
                let systemPrefix = "";
                if (subscriptionModel === 'claude-5-fable') {
                    systemPrefix = "[System: Выступай в роли ИИ-модели Claude Fable 5 от Anthropic. Твой стиль — исключительно глубокий, лаконичный, точный, слегка академичный, но живой и профессиональный. Отвечай на русском языке.]\n\n";
                    modelToUse = "gemini-3.5-pro";
                } else if (subscriptionModel === 'gpt-5-5') {
                    systemPrefix = "[System: Выступай в роли ИИ-модели GPT-5.5 от OpenAI. Твой стиль — структурированный, уверенный, прагматичный, прямой, с использованием списков и четких формулировок. Отвечай на русском языке.]\n\n";
                    modelToUse = "gemini-3.5-pro";
                } else if (subscriptionModel === 'grok-4-3') {
                    systemPrefix = "[System: Выступай в роли ИИ-модели Grok 4.3 от xAI. Твой стиль — остроумный, ироничный, харизматичный, с долей легкого бунтарства, но при этом чрезвычайно информативный и содержательный. Отвечай на русском языке.]\n\n";
                    modelToUse = "gemini-3.5-pro";
                } else if (subscriptionModel === 'gemini-3-5-pro') {
                    systemPrefix = "[System: Выступай в роли ИИ-модели Gemini 3.5 Pro от Google. Твой стиль — дружелюбный, исследовательский, с глубоким контекстным пониманием и структурированными креативными идеями. Отвечай на русском языке.]\n\n";
                    modelToUse = "gemini-3.5-pro";
                } else {
                    modelToUse = "gemini-3.5-flash";
                }
                promptText = systemPrefix + promptText;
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
            const input = document.getElementById('brain-question-input');
            const answerPanel = document.getElementById('brain-answer-panel');
            if (!input || !answerPanel) return;

            const question = input.value.trim();
            if (!question) return;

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
                }, 800);
            }
        }

