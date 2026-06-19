// Логика Интеллектуального Синдиката Новостей (Дайджесты)
// =======================================================

let followedNiches = [];
let digestHistory = [];
let activeDigest = null;

// Инициализация
function initDigests() {
    // 1. Загрузка ниш интересов
    try {
        const savedNiches = localStorage.getItem('life_folder_niches');
        if (savedNiches) {
            followedNiches = JSON.parse(savedNiches);
        } else {
            followedNiches = ["🛢️ Нефтегаз & Энергетика", "🤖 Искусственный Интеллект"];
            localStorage.setItem('life_folder_niches', JSON.stringify(followedNiches));
        }
    } catch(e) {
        followedNiches = ["🛢️ Нефтегаз & Энергетика", "🤖 Искусственный Интеллект"];
    }

    // 2. Загрузка истории дайджестов
    try {
        const savedDigests = localStorage.getItem('life_folder_digests');
        if (savedDigests) {
            digestHistory = JSON.parse(savedDigests);
        } else {
            digestHistory = getSeedDigests();
            localStorage.setItem('life_folder_digests', JSON.stringify(digestHistory));
        }
    } catch(e) {
        digestHistory = getSeedDigests();
    }

    // 3. Загрузка состояния расписания
    const scheduleCheck = document.getElementById('digest-schedule-check');
    if (scheduleCheck) {
        const scheduled = localStorage.getItem('life_folder_digest_scheduled') === 'true';
        scheduleCheck.checked = scheduled;
    }

    // 4. Рендеринг интерфейса
    renderNiches();
    renderDigestHistory();
}

// Рендеринг списка ниш
function renderNiches() {
    const container = document.getElementById('digest-niches-list');
    if (!container) return;
    container.innerHTML = "";

    followedNiches.forEach((niche, index) => {
        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.justifyContent = 'space-between';
        item.style.alignItems = 'center';
        item.style.padding = '0.4rem 0.6rem';
        item.style.background = 'rgba(255,255,255,0.02)';
        item.style.border = '1px solid rgba(255,255,255,0.05)';
        item.style.borderRadius = '8px';
        item.style.fontSize = '0.8rem';
        item.style.color = 'var(--text-main)';

        item.innerHTML = `
            <span style="display: flex; align-items: center; gap: 0.3rem;">📌 ${niche}</span>
            <button class="action-icon-btn" style="font-size: 0.8rem; background: transparent; border: none; color: var(--text-muted); cursor: pointer;" onclick="removeDigestNiche(${index})">✕</button>
        `;
        container.appendChild(item);
    });
}

// Добавление новой ниши
function addNewDigestNiche() {
    const input = document.getElementById('new-niche-input');
    if (!input) return;
    const value = input.value.trim();
    if (!value) return;

    if (followedNiches.includes(value)) {
        showToast("💡 Эта ниша уже добавлена!");
        return;
    }

    followedNiches.push(value);
    localStorage.setItem('life_folder_niches', JSON.stringify(followedNiches));
    input.value = "";
    try { SoundSynth.playClick(); } catch(e) {}
    renderNiches();
    showToast(`✅ Тема "${value}" добавлена в список отслеживания!`);
}

// Удаление ниши
function removeDigestNiche(index) {
    const removed = followedNiches[index];
    followedNiches.splice(index, 1);
    localStorage.setItem('life_folder_niches', JSON.stringify(followedNiches));
    try { SoundSynth.playClick(); } catch(e) {}
    renderNiches();
    showToast(`🗑️ Тема "${removed}" удалена из отслеживания.`);
}

// Рендеринг списка отчетов/дайджестов
function renderDigestHistory() {
    const container = document.getElementById('digest-history-list');
    if (!container) return;
    container.innerHTML = "";

    if (digestHistory.length === 0) {
        container.innerHTML = `<div style="font-size: 0.75rem; color: var(--text-muted); text-align: center; padding: 1rem;">Нет сгенерированных сводок</div>`;
        return;
    }

    // Рендерим по убыванию даты (свежие сверху)
    const sorted = [...digestHistory].sort((a, b) => b.timestamp - a.timestamp);

    sorted.forEach(digest => {
        const item = document.createElement('button');
        item.className = "filter-btn";
        item.style.width = '100%';
        item.style.textAlign = 'left';
        item.style.padding = '0.5rem 0.75rem';
        item.style.fontSize = '0.75rem';
        item.style.display = 'flex';
        item.style.flexDirection = 'column';
        item.style.gap = '0.2rem';
        item.style.cursor = 'pointer';
        item.style.background = (activeDigest && activeDigest.id === digest.id) ? 'rgba(139, 92, 246, 0.15)' : 'transparent';
        item.style.borderColor = (activeDigest && activeDigest.id === digest.id) ? 'rgba(139, 92, 246, 0.4)' : 'rgba(255,255,255,0.06)';

        item.onclick = () => {
            selectDigest(digest.id);
        };

        const dateStr = new Date(digest.timestamp).toLocaleDateString('ru-RU');
        item.innerHTML = `
            <div style="display: flex; justify-content: space-between; width: 100%;">
                <strong style="color: #fff; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; max-width: 180px;">${digest.niche}</strong>
                <span style="color: var(--accent-emerald); font-size: 0.65rem;">${digest.period === 'weekly' ? '7д' : digest.period === 'daily' ? '24ч' : '30д'}</span>
            </div>
            <div style="font-size: 0.65rem; color: var(--text-muted); display: flex; justify-content: space-between; width: 100%;">
                <span>📅 ${digest.dateRange}</span>
                <span>${dateStr}</span>
            </div>
        `;
        container.appendChild(item);
    });
}

// Выбор конкретной сводки для чтения
function selectDigest(id) {
    const digest = digestHistory.find(d => d.id === id);
    if (!digest) return;

    activeDigest = digest;
    try { SoundSynth.playClick(); } catch(e) {}

    // Рендерим подсветку в списке
    renderDigestHistory();

    const placeholder = document.getElementById('digest-placeholder');
    const loader = document.getElementById('digest-loader');
    const body = document.getElementById('digest-body');
    const actions = document.getElementById('digest-actions');

    if (placeholder) placeholder.style.display = 'none';
    if (loader) loader.style.display = 'none';
    
    if (body) {
        body.style.display = 'block';
        body.innerHTML = `
            <div style="border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.75rem; margin-bottom: 1rem;">
                <h4 style="margin: 0; font-size: 1rem; color: #fff;">${digest.title}</h4>
                <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 0.25rem;">
                    Ниша: <strong>${digest.niche}</strong> | Период: <strong>${digest.period === 'weekly' ? 'Еженедельный' : digest.period === 'daily' ? 'Суточный' : 'Месячный'}</strong> | Период дат: <strong>${digest.dateRange}</strong>
                </div>
            </div>
            <div class="digest-text-content" style="line-height: 1.6; font-size: 0.85rem; color: var(--text-main);">
                ${formatDigestMarkdown(digest.text)}
            </div>
        `;
    }

    if (actions) actions.style.display = 'flex';
}

// Вспомогательная разметка
function formatDigestMarkdown(text) {
    if (!text) return "";
    let html = text;
    // Simple markdown highlighting conversion
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/• (.*?)\n/g, '<li style="margin-left: 1rem; margin-bottom: 0.3rem;">$1</li>');
    html = html.replace(/\n\n/g, '<br><br>');
    return html;
}

// Запуск генерации сводки по запросу
async function triggerDigestGeneration() {
    if (followedNiches.length === 0) {
        showToast("⚠️ Пожалуйста, добавьте хотя бы одну нишу в список интересов!");
        return;
    }

    // Выбираем нишу (первую из списка или просим выбрать)
    // Для простоты генерируем по первой нише из списка
    const niche = followedNiches[0];
    const periodSelect = document.getElementById('digest-period-select');
    const period = periodSelect ? periodSelect.value : 'weekly';

    const placeholder = document.getElementById('digest-placeholder');
    const loader = document.getElementById('digest-loader');
    const loaderStatus = document.getElementById('digest-loader-status');
    const body = document.getElementById('digest-body');
    const actions = document.getElementById('digest-actions');
    const btn = document.getElementById('btn-generate-digest');

    if (placeholder) placeholder.style.display = 'none';
    if (body) body.style.display = 'none';
    if (actions) actions.style.display = 'none';
    if (btn) btn.disabled = true;

    if (loader) {
        loader.style.display = 'flex';
        if (loaderStatus) loaderStatus.innerText = `Синдикация новостей... Сканирование источников по теме "${niche}"...`;
    }

    try { SoundSynth.playCharge(); } catch(e) {}

    // Имитируем небольшую задержку
    setTimeout(async () => {
        if (loaderStatus) loaderStatus.innerText = `Обработка аналитической ИИ-моделью... Формирование выводов...`;
        
        setTimeout(async () => {
            const prompt = `Сгенерируй детальный профессиональный дайджест новостей и трендов за ${period} по нише: ${niche}. Включи подразделы: Главные события, Технологические прорывы, Влияние на рынок и Краткие выводы.`;
            let answer = "";
            
            try {
                // Если callAI доступен и работает
                if (typeof callAI === 'function') {
                    answer = await callAI(prompt, 'general');
                } else {
                    answer = getSimulatedDigestResponse(niche, period);
                }
            } catch(e) {
                answer = getSimulatedDigestResponse(niche, period);
            }

            const now = Date.now();
            const dateRange = period === 'weekly' ? '12.06.2026 - 19.06.2026' : period === 'daily' ? '18.06.2026 - 19.06.2026' : '19.05.2026 - 19.06.2026';
            const title = `${period === 'weekly' ? 'Еженедельный' : period === 'daily' ? 'Суточный' : 'Месячный'} аналитический отчет: ${niche}`;

            const newDigest = {
                id: "digest-" + now,
                niche: niche,
                period: period,
                dateRange: dateRange,
                title: title,
                text: answer,
                timestamp: now
            };

            digestHistory.push(newDigest);
            localStorage.setItem('life_folder_digests', JSON.stringify(digestHistory));

            if (btn) btn.disabled = false;
            
            selectDigest(newDigest.id);
            try { SoundSynth.playChime(); } catch(e) {}
            showToast("🎉 Свежая сводка успешно сгенерирована!");
        }, 1500);
    }, 1500);
}

// Сохранение в цифровой мозг
async function saveActiveDigestToBrain() {
    if (!activeDigest) return;

    if (typeof ideas === 'undefined') {
        showToast("⚠️ База данных мыслей не инициализирована!");
        return;
    }

    // Проверяем, нет ли уже этой мысли
    const checkText = `[Отчет: ${activeDigest.niche}] ${activeDigest.title}\n\n${activeDigest.text}`;
    const exists = ideas.some(i => i.text.substring(0, 100) === checkText.substring(0, 100));
    if (exists) {
        showToast("💡 Этот отчет уже сохранен в вашем Цифровом Мозге!");
        return;
    }

    const newThought = {
        id: Date.now().toString(),
        text: checkText,
        category: "Результаты",
        createdAt: new Date().toISOString(),
        status: "active"
    };

    ideas.push(newThought);
    
    try {
        if (typeof saveToFilesystem === 'function') {
            await saveToFilesystem();
        }
        if (typeof renderIdeas === 'function') {
            renderIdeas();
        }
        if (typeof updateSandboxSelector === 'function') {
            updateSandboxSelector();
        }
        try { SoundSynth.playChime(); } catch(e) {}
        showToast("📥 Отчет успешно сохранен в Цифровой Мозг (папка Результаты)!");
    } catch(err) {
        console.error("Failed to save digest to brain:", err);
        showToast("⚠️ Ошибка сохранения дайджеста.");
    }
}

// Публикация в общую Мастерскую Мира
function shareActiveDigestToFeed() {
    if (!activeDigest) return;

    if (typeof feedProjects === 'undefined') {
        showToast("⚠️ Лента Мастерской недоступна!");
        return;
    }

    const checkText = `[Отчет: ${activeDigest.niche}] ${activeDigest.title}\n\n${activeDigest.text}`;
    
    const creatorNick = profile.nickname || "@вы";
    const exists = feedProjects.some(p => p.originalId === activeDigest.id || (p.text.substring(0, 100) === checkText.substring(0, 100) && p.creator === creatorNick));
    
    if (exists) {
        showToast("💡 Этот отчет уже опубликован в Мастерской!");
        return;
    }

    const mapLocations = [
        { location: "Москва", x: 580, y: 130 },
        { location: "Силиконовая Долина", x: 140, y: 180 },
        { location: "Лондон", x: 460, y: 130 },
        { location: "Сидней", x: 860, y: 400 },
        { location: "Сеул", x: 800, y: 190 }
    ];
    const rLoc = mapLocations[Math.floor(Math.random() * mapLocations.length)];

    const feedItem = {
        id: "feed-" + Date.now(),
        originalId: activeDigest.id,
        text: checkText,
        category: "Результаты",
        creator: creatorNick,
        likes: 1, // пользователь ставит лайк при публикации
        location: rLoc.location,
        x: rLoc.x,
        y: rLoc.y,
        collaborations: [
            { id: "c-digest-" + Date.now(), role: "Эксперт / Аналитик", desc: "Обсуждение дайджеста и трендов в индустрии." }
        ],
        orders: [],
        teamSpecs: {}
    };

    feedProjects.unshift(feedItem);
    try { SoundSynth.playChime(); } catch(e) {}
    showToast("📤 Отчет опубликован в глобальном фиде Мастерской!");
    
    if (typeof renderFeed === 'function') {
        renderFeed();
    }
}

// Чтение вслух Aura Voice
function speakActiveDigest() {
    if (!activeDigest) return;

    // Очищаем текст от разметки для выразительной речи
    let textToSpeak = activeDigest.title + ".\n\n" + activeDigest.text;
    textToSpeak = textToSpeak.replace(/\*\*/g, "").replace(/\*/g, "").replace(/•/g, "Точка.").replace(/&rarr;/g, "переход к");

    try {
        if (typeof speakText === 'function') {
            speakText(textToSpeak);
        } else {
            // Native fallback
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(textToSpeak);
            utterance.lang = 'ru-RU';
            utterance.rate = 1.0;
            window.speechSynthesis.speak(utterance);
            showToast("🔊 Запущена озвучка сводки (Aura Voice)...");
        }
    } catch(e) {
        showToast("⚠️ Ошибка синтеза речи на устройстве.");
    }
}

// Расписание доставки новостей
function toggleDigestSchedule(checked) {
    localStorage.setItem('life_folder_digest_scheduled', checked);
    try { SoundSynth.playClick(); } catch(e) {}

    if (checked) {
        showToast("📅 Настроена автоматическая доставка дайджеста по понедельникам в 9:00!");
        
        // Симулируем добавление задачи планировщика
        console.log("Scheduled weekly digest background timer set.");
    } else {
        showToast("📅 Автоматическая доставка дайджестов отключена.");
    }
}

// Инициализируем при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    // Небольшая задержка, чтобы убедиться, что другие модули и БД подгрузились
    setTimeout(initDigests, 300);
});

// === ДЕФОЛТНЫЕ СЕМЕНА ДАННЫХ ===

function getSeedDigests() {
    return [
        {
            id: "seed-digest-1",
            niche: "🛢️ Нефтегаз & Энергетика",
            period: "weekly",
            dateRange: "12.06.2026 - 19.06.2026",
            title: "Еженедельный дайджест: Нефтегаз & Энергетика",
            text: "**Главные события:**\n• Цены на нефть марки Brent стабилизировались в районе $83.5 за баррель после очередного заседания ОПЕК+, подтвердившего продление добровольных сокращений добычи до конца третьего квартала 2026 года.\n• В Северном море запущена новая плавучая ветроэлектростанция, интегрированная с нефтяной платформой Hywind, снижающая выбросы CO2 платформы на 35%.\n\n**Технологические прорывы:**\n• Завершена сертификация первого в мире танкера-газовоза с обшивкой из графенового композита, снижающего испарение сжиженного природного газа (boil-off gas) на рекордные 40%.\n• В Техасе успешно протестирован метод роботизированного гидроразрыва с ультразвуковым зондированием пласта, повышающий дебит скважин на 18%.\n\n**Влияние на рынок:**\n• Усиление контроля за трансграничными углеродными налогами вынуждает газодобывающие компании ускорить внедрение улавливания и хранения углерода (CCS) на устьях скважин.\n\n**Краткие выводы:**\n• Индустрия движется по пути точечной автоматизации добычи и гибридизации морских платформ возобновляемыми источниками энергии.",
            timestamp: Date.now() - 3600000 * 24 * 2 // 2 дня назад
        },
        {
            id: "seed-digest-2",
            niche: "🤖 Искусственный Интеллект",
            period: "weekly",
            dateRange: "12.06.2026 - 19.06.2026",
            title: "Еженедельный дайджест: ИИ & WebGPU",
            text: "**Главные события:**\n• Релиз библиотеки Transformers.js v3 принес полноценную поддержку WebGPU в браузерных WebView-окружениях мобильных приложений. Локальный запуск моделей на телефонах ускорился в 4-6 раз.\n• Представлен бенчмарк автономных кодеров: модели Qwen 2.5 Coding превзошли GPT-4o в локальных средах без обращения к сети.\n\n**Технологические прорывы:**\n• Разработан новый метод квантования 2-bit (HQQ), позволяющий запускать 8-миллиардные модели на устройствах с объемом ОЗУ всего 4 ГБ.\n• Внедрены прерывания сборщика мусора WebView при WebGPU вычислениях, что решило проблему микрофризов при генерации кода.\n\n**Влияние на рынок:**\n• Смена фокуса разработки с гигантских серверных облаков на локальные гибридные ИИ (local-first AI), сохраняющие приватность пользовательских баз знаний.\n\n**Краткие выводы:**\n• Наступает эпоха автономных ИИ-ассистентов, работающих без интернета и снижающих затраты на серверные вызовы до нуля.",
            timestamp: Date.now() - 3600000 * 24 * 3 // 3 дня назад
        }
    ];
}

// Симуляция генерации дайджеста, если нет интернета
function getSimulatedDigestResponse(niche, period) {
    if (niche.includes("Нефтегаз") || niche.toLowerCase().includes("нефть")) {
        return `**Главные события:**
• Рост спроса на нефтепродукты в Азиатско-Тихоокеанском регионе привел к дефициту танкерного флота, фрахт судов класса VLCC вырос на 12%.
• Минэнерго объявило о расширении инвестиций в шельфовую добычу и модернизацию перерабатывающих мощностей.

**Технологические прорывы:**
• Проведены полевые испытания самовосстанавливающегося цемента для герметизации обсадных колонн скважин на глубинах более 4000 метров.
• ИИ-система сейсморазведочного анализа сократила время интерпретации трехмерных геологических профилей с 6 недель до 4 дней.

**Влияние на рынок:**
• Увеличивается разрыв цен между легкой малосернистой нефтью и тяжелыми сортами из-за ужесточения экологических стандастов судового топлива IMO 2026.

**Краткие выводы:**
• Автоматизация буровых установок и внедрение ИИ для интерпретации геофизических данных становятся ключевыми факторами снижения OPEX в текущем квартале.`;
    } else if (niche.includes("ИИ") || niche.toLowerCase().includes("интеллект") || niche.toLowerCase().includes("ai")) {
        return `**Главные события:**
• Анонсирована архитектура Mixture of Agents (MoA), позволяющая координировать работу 10 локальных ИИ-микромоделей для решения задач проектирования без задержек сети.
• Разработчики Chrome объявили о встраивании Gemini Nano непосредственно в ядро браузера с поддержкой прямого обращения через JavaScript API.

**Технологические прорывы:**
• Созданы легковесные нейросети сжатия видеопотоков на WebGPU, позволяющие рендерить виртуальных ассистентов в реальном времени с загрузкой процессора менее 10%.
• Открыт исходный код фреймворка Llama.cpp WebEdition, оптимизированного под WebAssembly.

**Влияние на рынок:**
• Массовый переход веб-инструментов на 100% оффлайн генерацию текстового контента и макетов.

**Краткие выводы:**
• Локализация вычислений становится стандартом для корпоративных приложений из-за соображений кибербезопасности и экономии трафика.`;
    } else {
        // Кастомная ниша
        return `**Главные события по теме "${niche}":**
• Аналитики зафиксировали резкий приток венчурного капитала в развитие стартапов в нише "${niche}" за последние 30 дней.
• Состоялась международная технологическая конференция, на которой ключевые игроки представили свои дорожные карты на второе полугодие.

**Технологические прорывы:**
• Запатентован новый композитный материал и алгоритм управления процессами в сфере "${niche}", снижающие энергопотребление оборудования на 25%.
• Представлена первая опенсорсная модель, предобученная на специфических отраслевых данных этой ниши.

**Влияние на рынок:**
• Компании, игнорирующие цифровую трансформацию в области "${niche}", рискуют потерять до 15% маржинальности в течение года.

**Краткие выводы:**
• Наблюдается высокий темп внедрения систем автоматического контроля и предиктивной аналитики, что ускоряет развитие ниши "${niche}" в глобальном масштабе.`;
    }
}
