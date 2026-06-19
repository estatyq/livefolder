// Главный координатор жизненного цикла приложения LifeFolder

        // ИНИЦИАЛИЗАЦИЯ
        window.addEventListener('DOMContentLoaded', () => {
            // Загрузка локализации
            let userLang = localStorage.getItem('life_folder_lang');
            if (!userLang) {
                const sysLang = navigator.language || navigator.userLanguage || 'en';
                const matched = ['en', 'uk', 'es', 'de', 'fr', 'it', 'pl', 'zh', 'ja', 'ru', 'pt', 'ko', 'tr', 'ar', 'hi', 'vi', 'th', 'nl', 'sv', 'cs'].find(l => sysLang.startsWith(l));
                userLang = matched || 'en';
                if (sysLang.startsWith('ua') || sysLang.startsWith('uk')) userLang = 'uk';
            }
            const langSelect = document.getElementById('lang-select');
            if (langSelect) langSelect.value = userLang;
            const welcomeLangSelect = document.getElementById('welcome-lang-select');
            if (welcomeLangSelect) welcomeLangSelect.value = userLang;
            translateUI(userLang);

            // Загрузка темы оформления
            const savedTheme = localStorage.getItem('life_folder_theme') || 'default';
            applyTheme(savedTheme);
            const themeSelect = document.getElementById('theme-select');
            if (themeSelect) themeSelect.value = savedTheme;

            // Загрузка API-ключа и модели
            geminiApiKey = localStorage.getItem('gemini_api_key') || "";
            document.getElementById('api-key-input').value = geminiApiKey;
            
            const savedModel = localStorage.getItem('gemini_api_model') || "gemini-3.5-pro";
            document.getElementById('model-select').value = savedModel;

            // Загрузка состояния чекбокса интернет-поиска
            document.getElementById('search-enable-check').checked = localStorage.getItem('gemini_use_search') === 'true';

            // Настройки Windsurf-style ИИ-панели
            aiConnectionMode = localStorage.getItem('ai_connection_mode') || 'subscription';
            subscriptionModel = localStorage.getItem('subscription_model') || 'auto';
            subscriptionUsage = parseInt(localStorage.getItem('subscription_usage') || '0', 10);
            
            const subModelSelect = document.getElementById('sub-model-select');
            if (subModelSelect) subModelSelect.value = subscriptionModel;
            
            setAiConnectionMode(aiConnectionMode);
            if (typeof syncUserBudget === 'function') {
                syncUserBudget();
            } else {
                updateQuotaUI();
            }

            apiProxyUrl = localStorage.getItem('api_proxy_url') || "";
            const proxyUrlInput = document.getElementById('api-proxy-url-input');
            if (proxyUrlInput) proxyUrlInput.value = apiProxyUrl;

            updateApiBadge();

            // Загрузка сохраненных идей
            if (typeof isNative !== 'undefined' && isNative) {
                // На мобильных устройствах автоматически инициализируем подключение к папке в Документах
                connectFolder();
            } else {
                const stored = localStorage.getItem('my_life_library');
                if (stored) {
                    checkAndLoadData(stored);
                } else {
                    ideas = typeof defaultIdeas !== 'undefined' ? [...defaultIdeas] : [];
                    chats = [];
                    profile = { nickname: "@username", avatar: "👤" };
                    saveToLocalStorage();
                }
            }

            // Загрузка профиля (совместимость)
            const savedNick = localStorage.getItem('life_folder_profile_nickname');
            const savedAvatar = localStorage.getItem('life_folder_profile_avatar');
            if (savedNick && (!profile.nickname || profile.nickname === "@username")) profile.nickname = savedNick;
            if (savedAvatar && (!profile.avatar || profile.avatar === "👤")) profile.avatar = savedAvatar;

            loadCategories();
            selectedCategoryVal = categories.length > 0 ? categories[0].name : "Проекты";
            updateProfileUI();

            renderCategoryPills();
            renderIdeas();
            updateSandboxSelector();

            // Показ модалки приветствия (только при первом посещении)
            if (!localStorage.getItem('life_folder_welcomed')) {
                const isMob = typeof isNative !== 'undefined' && isNative;
                // Прямое подключение папки доступно только через File System Access API
                // (Chrome/Edge на десктопе). На мобильных и в браузерах без поддержки —
                // прячем кнопку «Подключить папку», чтобы не обещать недоступное.
                const folderApiAvailable = !isMob && typeof window.showDirectoryPicker === 'function';
                if (!folderApiAvailable) {
                    const connectBtn = document.getElementById('welcome-connect-btn');
                    if (connectBtn) connectBtn.style.display = 'none';
                    const subdesc = document.getElementById('welcome-subdesc-text');
                    if (subdesc) subdesc.style.display = 'none';

                    const demoBtn = document.getElementById('welcome-demo-btn');
                    if (demoBtn) {
                        demoBtn.setAttribute('data-i18n', 'welcome_btn_start');
                        demoBtn.innerText = _t('welcome_btn_start') || 'Начать';
                    }
                }
                
                // Инициализация значения в селекторе языка модалки
                const welcomeLangSelect = document.getElementById('welcome-lang-select');
                if (welcomeLangSelect) welcomeLangSelect.value = userLang;

                document.getElementById('welcome-modal').classList.add('active');
            }

            // Обработка Ctrl+Enter в textarea
            document.getElementById('thought-input').addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key === 'Enter') {
                    addThought();
                }
            });

            // iOS/WKWebView: метим платформу и прячем недоступные фичи (голосовой ввод текста)
            applyPlatformQuirks();
        });

        // Определяем платформу и скрываем фичи, которых нет в текущей среде.
        // Класс вешаем на documentElement, т.к. applyTheme() обнуляет body.className.
        function applyPlatformQuirks() {
            let platform = 'web';
            try {
                if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
                    platform = window.Capacitor.getPlatform();
                }
            } catch (e) {}
            document.documentElement.classList.add(`platform-${platform}`);

            // SpeechRecognition (голосовой ввод текстом) отсутствует в WKWebView на iOS
            // и в части браузеров — прячем кнопку, чтобы не обещать недоступное.
            const speechOK = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
            if (!speechOK) {
                document.querySelectorAll('.speech-input-btn').forEach(el => { el.style.display = 'none'; });
            }
        }

        function switchTab(tabId, btn) {
            try {
                SoundSynth.playClick();
            } catch(e) {}

            // Закрываем мобильное меню при выборе вкладки
            toggleMobileSidebar(false);

            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
            document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
            
            document.getElementById(`tab-${tabId}`).classList.add('active');
            
            // Находим кнопку, которая вызвала событие
            if (btn) {
                btn.classList.add('active');
            } else if (window.event && window.event.currentTarget) {
                window.event.currentTarget.classList.add('active');
            } else {
                const navItems = document.querySelectorAll('.nav-item');
                navItems.forEach(item => {
                    if (item.getAttribute('onclick') && item.getAttribute('onclick').includes(`'${tabId}'`)) {
                        item.classList.add('active');
                    }
                });
            }

            if (tabId === 'oracle') {
                resetOracleCard();
                setTimeout(initGarden, 80); // Инициализация Сада Идей
            } else {
                // Отключаем цикл анимации сада для экономии ресурсов
                if (gardenAnimationId) {
                    cancelAnimationFrame(gardenAnimationId);
                    gardenAnimationId = null;
                }
            }

            if (tabId === 'feed') {
                if (typeof currentFeedView !== 'undefined') {
                    if (currentFeedView === 'list') renderFeed();
                    else if (currentFeedView === 'map') renderWorldMap();
                    else if (currentFeedView === 'collab') {
                        renderCollaborations();
                        updateCollabIdeaSelect();
                    }
                } else {
                    renderFeed();
                }
            }

            if (tabId === 'sandbox') {
                if (typeof updateSandboxSelector === 'function') updateSandboxSelector();
                if (typeof loadProjectFiles === 'function') loadProjectFiles();
                if (typeof switchSandboxMobileTab === 'function') switchSandboxMobileTab('chat');
            }

            if (tabId === 'radar') {
                // Радар (бывший «Синдикат новостей») — перерисовываем ниши и историю сводок
                if (typeof initDigests === 'function') initDigests();
            }
        }

        // РЕНДЕРИНГ МЫСЛЕЙ
        function renderIdeas() {
            const container = document.getElementById('timeline-container');
            container.innerHTML = "";

            const filtered = ideas.filter(idea => {
                let matchesCategory = false;
                if (currentFilterCategory === "Все") {
                    matchesCategory = true;
                } else {
                    let ideaCat = idea.category;
                    if (ideaCat === "Идея") ideaCat = "Идеи";
                    else if (ideaCat === "Проект") ideaCat = "Проекты";
                    else if (ideaCat === "Воспоминание") ideaCat = "Жизнь";
                    else if (ideaCat === "Инсайт") ideaCat = "Шаблоны";
                    matchesCategory = (ideaCat === currentFilterCategory);
                }
                const searchVal = document.getElementById('search-input').value.toLowerCase();
                const matchesSearch = idea.text.toLowerCase().includes(searchVal);
                return matchesCategory && matchesSearch;
            });

            // Сортировка: новые сверху
            filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            if (filtered.length === 0) {
                container.innerHTML = `<div class="collider-placeholder" style="grid-column: 1/-1;">Пока нет мыслей в этой категории. Запишите что-нибудь сверху!</div>`;
                return;
            }

            filtered.forEach(idea => {
                const date = new Date(idea.createdAt);
                const dateStr = date.toLocaleDateString('ru-RU') + " " + date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
                
                const isProjectOrIdea = idea.category === 'Идея' || idea.category === 'Проект' || idea.category === 'Идеи' || idea.category === 'Проекты';
                
                let ideaCat = idea.category;
                if (ideaCat === "Идея") ideaCat = "Идеи";
                else if (ideaCat === "Проект") ideaCat = "Проекты";
                else if (ideaCat === "Воспоминание") ideaCat = "Жизнь";
                else if (ideaCat === "Инсайт") ideaCat = "Шаблоны";
                
                let emoji = '📝';
                if (ideaCat === 'Обо мне') emoji = '👤';
                else if (ideaCat === 'Здоровье') emoji = '🌿';
                else if (ideaCat === 'Семья') emoji = '🏠';
                else if (ideaCat === 'Идеи') emoji = '💡';
                else if (ideaCat === 'Проекты') emoji = '🛠️';
                else if (ideaCat === 'Жизнь') emoji = '🌟';
                else if (ideaCat === 'Шаблоны') emoji = '📄';
                else if (ideaCat === 'Результаты') emoji = '🏆';
                else if (ideaCat === 'Вопросы') emoji = '❓';

                const card = document.createElement('div');
                card.className = "thought-card";
                card.id = `thought-card-${idea.id}`;
                card.innerHTML = `
                    <div class="thought-meta">
                        <div class="meta-left">
                            <span class="cat-tag" data-cat="${ideaCat}">${emoji} ${getLocalizedCategoryName(idea.category)}</span>
                            <span class="date-badge">${dateStr}</span>
                        </div>
                        <div class="card-actions" style="display: flex; gap: 0.4rem; align-items: center;">
                            <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; background: rgba(139, 92, 246, 0.1); border: 1px solid rgba(139, 92, 246, 0.3); border-radius: 4px; color: #a78bfa;" onclick="pushIdea('${idea.id}')">🌐 Пуш</button>
                            <button class="action-icon-btn delete" onclick="deleteThought('${idea.id}')">🗑️</button>
                        </div>
                    </div>
                    ${renderThoughtText(idea)}
                    ${idea.audioData ? `
                        <div style="margin-top: 0.75rem; width: 100%;">
                            <audio src="${idea.audioData}" controls style="width: 100%; height: 36px;"></audio>
                        </div>
                    ` : ''}
                    
                    ${isProjectOrIdea ? `
                        <div class="team-panel-section" style="margin-top: 1rem; border-top: 1px dashed var(--border-color); padding-top: 0.75rem;">
                            <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 0.5rem; font-weight: 600;">👥 Спросить команду проекта:</div>
                            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.25rem;">
                                <button class="filter-btn" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; border-color: rgba(16, 185, 129, 0.3);" onclick="showTeamSpec('${idea.id}', 'designer')">🎨 Дизайнера</button>
                                <button class="filter-btn" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; border-color: rgba(139, 92, 246, 0.3);" onclick="showTeamSpec('${idea.id}', 'programmer')">💻 Программиста</button>
                                <button class="filter-btn" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; border-color: rgba(245, 158, 11, 0.3);" onclick="showTeamSpec('${idea.id}', 'pm')">📋 Проджект-менеджера</button>
                                <button class="filter-btn" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; border-color: rgba(59, 130, 246, 0.3);" onclick="showTeamSpec('${idea.id}', 'marketer')">📢 Маркетолога</button>
                                <button class="filter-btn" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; border-color: rgba(236, 72, 153, 0.3);" onclick="showTeamSpec('${idea.id}', 'analyst')">📊 Аналитика</button>
                                <button class="filter-btn" style="padding: 0.25rem 0.6rem; font-size: 0.75rem; border-color: rgba(244, 63, 94, 0.3);" onclick="showTeamSpec('${idea.id}', 'lawyer')">⚖️ Юриста</button>
                            </div>
                            <div id="team-spec-output-${idea.id}" style="display: none; margin-top: 0.75rem; padding: 0.75rem; background: rgba(0,0,0,0.2); border-left: 3px solid var(--accent-purple); border-radius: 0 8px 8px 0; font-size: 0.85rem; line-height: 1.4; white-space: pre-wrap; color: var(--text-main);"></div>
                        </div>
                    ` : ''}

                    <div class="thought-footer" style="margin-top: 0.75rem;">
                        <label class="collider-checkbox-label">
                            <input type="checkbox" data-id="${idea.id}" ${selectedColliderIds.includes(idea.id) ? 'checked' : ''} onchange="toggleColliderSelection(this)">
                            В коллайдер
                        </label>
                        <span style="font-size:0.75rem; color:var(--text-muted);">
                            ${idea.status === 'growing' ? '🌱 растет' : '⚡ активно'}
                        </span>
                    </div>
                `;
                container.appendChild(card);
            });
        }

        function escapeHTML(str) {
            if (!str) return "";
            return str.replace(/[&<>'"]/g,
                tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
            );
        }

        function renderThoughtText(idea) {
            const isPlan = idea.isPlan || idea.text.includes('[ ]') || idea.text.includes('[x]') || idea.text.includes('[X]');
            if (!isPlan) {
                return `<div class="thought-text" style="white-space: pre-wrap;">${escapeHTML(idea.text)}</div>`;
            }

            const lines = idea.text.split('\n');
            let html = '<div class="thought-text checklist-container">';
            lines.forEach((line, idx) => {
                const match = line.match(/^(\s*(?:[-*]\s*)?\[([ xX])\]\s*)(.*)$/);
                if (match) {
                    const checkedChar = match[2].toLowerCase();
                    const content = match[3];
                    const isChecked = checkedChar === 'x';
                    html += `
                        <div class="checklist-item ${isChecked ? 'checked' : ''}" style="display: flex; align-items: flex-start; gap: 0.5rem; margin: 0.35rem 0;">
                            <input type="checkbox" ${isChecked ? 'checked' : ''} 
                                   style="margin-top: 0.2rem; cursor: pointer; width: 14px; height: 14px;" 
                                   onchange="toggleChecklistItem('${idea.id}', ${idx}, this.checked)">
                            <span style="${isChecked ? 'text-decoration: line-through; opacity: 0.55;' : ''}">${escapeHTML(content)}</span>
                        </div>
                    `;
                } else {
                    html += `<div class="checklist-text-line" style="margin: 0.25rem 0; min-height: 1em;">${escapeHTML(line)}</div>`;
                }
            });
            html += '</div>';
            return html;
        }

        async function toggleChecklistItem(ideaId, lineIndex, isChecked) {
            try { SoundSynth.playClick(); } catch(e) {}
            const idea = ideas.find(i => i.id === ideaId);
            if (!idea) return;

            const lines = idea.text.split('\n');
            if (lineIndex < 0 || lineIndex >= lines.length) return;

            const line = lines[lineIndex];
            const match = line.match(/^(\s*(?:[-*]\s*)?\[)([ xX])(\]\s*.*)$/);
            if (match) {
                const prefix = match[1];
                const suffix = match[3];
                const newChar = isChecked ? 'x' : ' ';
                lines[lineIndex] = `${prefix}${newChar}${suffix}`;
                idea.text = lines.join('\n');

                await saveToFilesystem();
                renderIdeas();
            }
        }
        window.toggleChecklistItem = toggleChecklistItem;

        // ДОБАВЛЕНИЕ МЫСЛИ
        // Блокировка кнопок архива + индикатор на время асинхронной операции (ИИ/запись на диск).
        // Эмодзи живёт вне <span data-i18n>, поэтому меняем только текст внутри спана и восстанавливаем его.
        function setArchiveBusy(busy, which) {
            const saveBtn = document.getElementById('save-thought-btn');
            const askBtn = document.getElementById('ask-brain-btn');
            [saveBtn, askBtn].forEach(b => {
                if (!b) return;
                b.disabled = busy;
                b.style.opacity = busy ? '0.6' : '';
                b.style.pointerEvents = busy ? 'none' : '';
            });
            const target = which === 'ask' ? askBtn : saveBtn;
            if (!target) return;
            const span = target.querySelector('span');
            if (!span) return;
            if (busy) {
                if (!target.dataset.origLabel) target.dataset.origLabel = span.textContent;
                span.textContent = which === 'ask' ? 'Думаю…' : 'Сохраняю…';
            } else if (target.dataset.origLabel) {
                span.textContent = target.dataset.origLabel;
                delete target.dataset.origLabel;
            }
        }

        async function addThought() {
            const input = document.getElementById('thought-input');
            const text = input.value.trim();
            if (!text && !lastRecordedAudioData) return;

            // Бэкап аудио: deleteArchiveAudioPreview() обнулит lastRecordedAudioData,
            // поэтому фиксируем его до начала и применяем только при успехе.
            const audioBackup = lastRecordedAudioData;

            let finalOutputText = text;
            if (!finalOutputText && audioBackup) {
                finalOutputText = "🎙️ Голосовая заметка";
            }

            // Проверяем, включен ли режим плана
            const planCheck = document.getElementById('plan-mode-check');
            let isPlan = false;
            if (planCheck && planCheck.checked) {
                isPlan = true;
                const lines = finalOutputText.split('\n');
                const processedLines = lines.map(line => {
                    const trimmed = line.trim();
                    if (!trimmed) return line;
                    // Если строка уже начинается с чекбокса типа [ ] или [x], не трогаем
                    if (/^(?:\*|-)?\s*\[[ xX]\]/.test(trimmed)) {
                        return line;
                    }
                    return `[ ] ${line}`;
                });
                finalOutputText = processedLines.join('\n');
            }

            setArchiveBusy(true, 'save');
            let pushedId = null;
            try {
                // Проверяем, включена ли авто-классификация
                const aiCheck = document.getElementById('ai-classify-check');
                let category = selectedCategoryVal;
                if (aiCheck && aiCheck.checked && typeof classifyThought === 'function') {
                    category = await classifyThought(finalOutputText);
                }

                const newThought = {
                    id: Date.now().toString(),
                    text: finalOutputText,
                    category: category,
                    createdAt: new Date().toISOString(),
                    status: (category === 'Проекты' || category === 'Идеи' || category === 'Проект' || category === 'Идея') ? 'growing' : 'active',
                    isPlan: isPlan
                };
                if (audioBackup) {
                    newThought.audioData = audioBackup;
                }

                pushedId = newThought.id;
                ideas.push(newThought);
                // КРИТИЧНО: сохраняем ДО очистки поля. Если saveToFilesystem упадёт
                // (например, QuotaExceededError в localStorage) — откатываем и не теряем текст.
                await saveToFilesystem();

                // Успех — теперь безопасно очищаем ввод
                input.value = "";
                if (planCheck) planCheck.checked = false;
                deleteArchiveAudioPreview();
                renderIdeas();
                updateSandboxSelector();
            } catch (err) {
                console.error("Не удалось сохранить мысль:", err);
                if (pushedId) ideas = ideas.filter(i => i.id !== pushedId);
                if (typeof showToast === 'function') {
                    showToast("⚠️ Не удалось сохранить. Текст остался в поле — попробуйте ещё раз.");
                }
            } finally {
                setArchiveBusy(false, 'save');
            }
        }

        function selectCategory(btn) {
            try { SoundSynth.playClick(); } catch(e) {}
            document.querySelectorAll('.category-pill').forEach(pill => pill.classList.remove('selected'));
            btn.classList.add('selected');
            selectedCategoryVal = btn.dataset.cat;
        }

        // УДАЛЕНИЕ
        async function deleteThought(id) {
            if (!confirm("Удалить эту мысль из библиотеки?")) return;
            ideas = ideas.filter(idea => idea.id !== id);
            selectedColliderIds = selectedColliderIds.filter(cid => cid !== id);
            
            await saveToFilesystem();
            renderIdeas();
            updateSandboxSelector();
            updateColliderPanel();
        }

        function filterCategory(cat, btn) {
            try { SoundSynth.playClick(); } catch(e) {}
            if (btn) {
                const parent = btn.parentElement;
                if (parent) {
                    parent.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                }
                btn.classList.add('active');
            } else {
                document.querySelectorAll('.filter-group .filter-btn').forEach(b => b.classList.remove('active'));
            }
            currentFilterCategory = cat;
            renderIdeas();
        }

        function filterThoughts() {
            renderIdeas();
        }

        // ГОЛОСОВОЙ ВВОД (Aura Voice Input)
        let voiceRecognition = null;
        let isRecording = false;

        function initVoiceRecognition() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                return null;
            }
            const rec = new SpeechRecognition();
            rec.continuous = true;
            rec.interimResults = true;
            rec.lang = 'ru-RU';

            rec.onstart = () => {
                isRecording = true;
                const btn = document.getElementById('mic-btn');
                if (btn) btn.classList.add('recording');
                const textarea = document.getElementById('thought-input');
                if (textarea) textarea.dataset.baseText = textarea.value;
            };

            rec.onend = () => {
                isRecording = false;
                const btn = document.getElementById('mic-btn');
                if (btn) btn.classList.remove('recording');
                const textarea = document.getElementById('thought-input');
                if (textarea) delete textarea.dataset.baseText;
            };

            rec.onerror = (e) => {
                console.error("Speech recognition error:", e);
                isRecording = false;
                const btn = document.getElementById('mic-btn');
                if (btn) btn.classList.remove('recording');
            };

            rec.onresult = (e) => {
                const textarea = document.getElementById('thought-input');
                if (!textarea) return;
                
                let finalTrans = "";
                let interimTrans = "";
                for (let i = e.resultIndex; i < e.results.length; ++i) {
                    if (e.results[i].isFinal) {
                        finalTrans += e.results[i][0].transcript;
                    } else {
                        interimTrans += e.results[i][0].transcript;
                    }
                }
                
                const base = textarea.dataset.baseText || "";
                if (finalTrans) {
                    const newBase = (base.trim() + " " + finalTrans).trim();
                    textarea.dataset.baseText = newBase;
                    textarea.value = newBase;
                } else {
                    textarea.value = (base.trim() + " " + interimTrans).trim();
                }
            };

            return rec;
        }

        function toggleVoiceInput(e) {
            if (e) e.stopPropagation();
            try { SoundSynth.playClick(); } catch(err) {}

            if (!voiceRecognition) {
                voiceRecognition = initVoiceRecognition();
            }

            if (!voiceRecognition) {
                alert("Распознавание речи не поддерживается вашим браузером. Попробуйте использовать Chrome, Edge или Safari.");
                return;
            }

            if (isRecording) {
                voiceRecognition.stop();
            } else {
                voiceRecognition.start();
            }
        }

        // ТЕМЫ ОФОРМЛЕНИЯ
        function applyTheme(themeName) {
            document.body.className = ""; // Сброс
            if (themeName !== 'default') {
                document.body.classList.add(`theme-${themeName}`);
            }
        }

        function changeTheme(themeName) {
            try { SoundSynth.playClick(); } catch(err) {}
            applyTheme(themeName);
            localStorage.setItem('life_folder_theme', themeName);
        }

        // УПРАВЛЕНИЕ МОБИЛЬНЫМ МЕНЮ (САЙДБАРОМ)
        function toggleMobileSidebar(open) {
            const sidebar = document.querySelector('.sidebar');
            const backdrop = document.getElementById('sidebar-backdrop');
            if (!sidebar || !backdrop) return;

            const isOpen = sidebar.classList.contains('open');
            const targetState = (typeof open === 'boolean') ? open : !isOpen;

            if (targetState) {
                sidebar.classList.add('open');
                backdrop.classList.add('active');
            } else {
                sidebar.classList.remove('open');
                backdrop.classList.remove('active');
            }
        }

        function updateProfileUI() {
            const nickInput = document.getElementById('profile-nickname-input');
            const avatarSelect = document.getElementById('profile-avatar-select');
            if (nickInput && profile.nickname) {
                nickInput.value = profile.nickname;
            }
            if (avatarSelect && profile.avatar) {
                avatarSelect.value = profile.avatar;
            }
        }

        function saveProfileSettings() {
            const nickInput = document.getElementById('profile-nickname-input');
            const avatarSelect = document.getElementById('profile-avatar-select');
            if (nickInput) profile.nickname = nickInput.value.trim() || "@username";
            if (avatarSelect) profile.avatar = avatarSelect.value || "👤";
            
            localStorage.setItem('life_folder_profile_nickname', profile.nickname);
            localStorage.setItem('life_folder_profile_avatar', profile.avatar);
            
            saveToLocalStorage();
            saveToFilesystem();
            showToast("👤 Профиль автора сохранен!");
        }

        // --- ДИКТАФОН В АРХИВЕ ---
        let lastRecordedAudioData = null;

        async function toggleAudioRecording(e) {
            if (e) e.stopPropagation();
            try { SoundSynth.playClick(); } catch(err) {}

            const btn = document.getElementById('audio-record-btn');
            const panel = document.getElementById('archive-recording-panel');
            const timer = document.getElementById('archive-recording-timer');
            const canvas = document.getElementById('archive-recording-canvas');

            if (AudioRecorder.isRecording) {
                AudioRecorder.stop();
            } else {
                btn.classList.add('recording');
                panel.style.display = 'flex';
                document.getElementById('archive-audio-preview-container').style.display = 'none';

                await AudioRecorder.start(
                    // onStop
                    (base64Data) => {
                        btn.classList.remove('recording');
                        panel.style.display = 'none';
                        lastRecordedAudioData = base64Data;
                        
                        const preview = document.getElementById('archive-audio-preview');
                        const previewContainer = document.getElementById('archive-audio-preview-container');
                        if (preview && previewContainer) {
                            preview.src = base64Data;
                            previewContainer.style.display = 'flex';
                        }
                    },
                    // onTimeUpdate
                    (duration) => {
                        const mins = Math.floor(duration / 60).toString().padStart(2, '0');
                        const secs = (duration % 60).toString().padStart(2, '0');
                        timer.innerText = `${mins}:${secs}`;
                    },
                    canvas
                );
            }
        }

        function cancelArchiveAudioRecording() {
            try { SoundSynth.playClick(); } catch(err) {}
            AudioRecorder.cleanup();
            document.getElementById('audio-record-btn').classList.remove('recording');
            document.getElementById('archive-recording-panel').style.display = 'none';
        }

        function stopArchiveAudioRecording() {
            try { SoundSynth.playClick(); } catch(err) {}
            AudioRecorder.stop();
        }

        function deleteArchiveAudioPreview() {
            try { SoundSynth.playClick(); } catch(err) {}
            lastRecordedAudioData = null;
            const preview = document.getElementById('archive-audio-preview');
            if (preview) preview.src = "";
            document.getElementById('archive-audio-preview-container').style.display = 'none';
        }

        // --- ДИНАМИЧЕСКИЕ КАТЕГОРИИ ---
        let categories = [];
        const DEFAULT_CATEGORIES = [
            { name: "Проекты", icon: "🛠️", color: "#eab308" },
            { name: "Идеи", icon: "💡", color: "#f43f5e" },
            { name: "Обо мне", icon: "👤", color: "#3b82f6" },
            { name: "Здоровье", icon: "🌿", color: "#10b981" },
            { name: "Семья", icon: "🏠", color: "#14b8a6" },
            { name: "Жизнь", icon: "🌟", color: "#ec4899" },
            { name: "Шаблоны", icon: "📄", color: "#8b5cf6" },
            { name: "Результаты", icon: "🏆", color: "#f97316" }
        ];

        const CATEGORY_COLORS_POOL = [
            "#3b82f6", // blue
            "#10b981", // emerald
            "#14b8a6", // teal
            "#f43f5e", // rose
            "#eab308", // yellow
            "#ec4899", // pink
            "#8b5cf6", // purple
            "#f97316", // orange
            "#06b6d4", // cyan
            "#84cc16", // lime
            "#a855f7"  // purple-light
        ];

        function hexToRgb(hex) {
            hex = hex.replace('#', '');
            if (hex.length === 3) {
                hex = hex.split('').map(c => c + c).join('');
            }
            const num = parseInt(hex, 16);
            return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
        }

        function loadCategories() {
            const stored = localStorage.getItem('life_folder_custom_categories');
            if (stored) {
                try {
                    categories = JSON.parse(stored);
                } catch (e) {
                    categories = [...DEFAULT_CATEGORIES];
                }
            } else {
                categories = [...DEFAULT_CATEGORIES];
            }
            // Регистрируем цвета категорий в garden.js
            categories.forEach(cat => {
                if (cat.color && typeof categoryColors !== 'undefined') {
                    categoryColors[cat.name] = cat.color;
                    // Также добавляем варианты в единственном числе
                    if (cat.name === 'Идеи') categoryColors['Идея'] = cat.color;
                    if (cat.name === 'Проекты') categoryColors['Проект'] = cat.color;
                }
            });
        }

        function saveCategories() {
            localStorage.setItem('life_folder_custom_categories', JSON.stringify(categories));
        }

        function renderCategoryPills() {
            // 1. Быстрый выбор категорий при добавлении мысли
            const quickAddGroup = document.getElementById('quick-add-categories');
            if (quickAddGroup) {
                quickAddGroup.innerHTML = categories.map(cat => {
                    const isSelected = selectedCategoryVal === cat.name;
                    return `
                        <button class="category-pill ${isSelected ? 'selected' : ''}" 
                                data-cat="${cat.name}" 
                                style="position: relative;"
                                onclick="selectCategory(this)">
                            <span>${cat.icon} ${getLocalizedCategoryName(cat.name)}</span>
                            <span class="delete-cat-btn" onclick="deleteCategoryPrompt(event, '${cat.name}')" title="Удалить категорию">✕</span>
                        </button>
                    `;
                }).join('') + `
                    <button class="category-pill add-cat-btn" 
                            onclick="addNewCategoryPrompt()" 
                            style="background: rgba(255,255,255,0.05); border: 1px dashed rgba(255,255,255,0.2); font-weight: bold;" 
                            title="Добавить категорию">➕</button>
                `;
            }

            // 2. Рендеринг в панели фильтров таймлайна
            const filterGroup = document.getElementById('timeline-filter-categories');
            if (filterGroup) {
                const activeFilter = typeof currentFilterCategory !== 'undefined' ? currentFilterCategory : 'Все';
                filterGroup.innerHTML = `
                    <button class="filter-btn ${activeFilter === 'Все' ? 'active' : ''}" data-filter="Все" onclick="filterCategory('Все', this)">Все</button>
                ` + categories.map(cat => {
                    const isActive = activeFilter === cat.name;
                    return `
                        <button class="filter-btn ${isActive ? 'active' : ''}" data-filter="${cat.name}" onclick="filterCategory('${cat.name}', this)">
                            ${cat.icon} ${getLocalizedCategoryName(cat.name)}
                        </button>
                    `;
                }).join('');
            }

            // 3. Рендеринг в Легенде Сада Идей (таб Оракула)
            const gardenLegend = document.getElementById('garden-legend-categories');
            if (gardenLegend) {
                const activeFilter = typeof currentFilterCategory !== 'undefined' ? currentFilterCategory : 'Все';
                gardenLegend.innerHTML = categories.map(cat => {
                    const isActive = activeFilter === cat.name;
                    const catColor = (typeof categoryColors !== 'undefined' && categoryColors[cat.name]) ? categoryColors[cat.name] : '#a78bfa';
                    const rgb = hexToRgb(catColor);
                    const bg = isActive ? `rgba(${rgb}, 0.25)` : `rgba(${rgb}, 0.08)`;
                    const border = isActive ? `1px solid ${catColor}` : `1px solid rgba(${rgb}, 0.15)`;
                    const opacity = (activeFilter === 'Все' || isActive) ? '1' : '0.55';

                    return `
                        <span onclick="filterFromGardenLegend('${cat.name}')" 
                              style="display:inline-flex; align-items:center; gap:0.2rem; background:${bg}; color:${catColor}; padding:3px 8px; border-radius:10px; border:${border}; font-weight: 500; cursor: pointer; transition: all 0.2s ease; opacity: ${opacity}; user-select: none;">
                            ${cat.icon} ${getLocalizedCategoryName(cat.name)}
                        </span>
                    `;
                }).join('');
            }
        }

        function addNewCategoryPrompt() {
            try { SoundSynth.playClick(); } catch(e) {}
            const inputStr = prompt("Введите название новой категории (например: 🍳 Еда):");
            if (!inputStr) return;

            const trimmed = inputStr.trim();
            if (!trimmed) return;

            // Извлечение эмодзи и имени
            const emojiMatch = trimmed.match(/^([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF])\s*(.*)$/);

            let icon = "🏷️";
            let name = trimmed;
            if (emojiMatch) {
                icon = emojiMatch[1];
                name = emojiMatch[2].trim();
            }

            if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
                alert("Категория с таким названием уже существует!");
                return;
            }

            const color = CATEGORY_COLORS_POOL[categories.length % CATEGORY_COLORS_POOL.length];

            categories.push({ name, icon, color });
            
            if (typeof categoryColors !== 'undefined') {
                categoryColors[name] = color;
            }

            saveCategories();
            renderCategoryPills();
            showToast(`Категория "${name}" добавлена!`);
        }

        function deleteCategoryPrompt(event, catName) {
            if (event) event.stopPropagation();
            try { SoundSynth.playClick(); } catch(e) {}

            if (categories.length <= 1) {
                alert("Должна остаться хотя бы одна категория!");
                return;
            }

            if (!confirm(`Вы уверены, что хотите удалить категорию "${catName}"? Это не удалит мысли, но они потеряют категорию.`)) return;

            categories = categories.filter(c => c.name !== catName);

            if (selectedCategoryVal === catName) {
                selectedCategoryVal = categories[0].name;
            }
            if (currentFilterCategory === catName) {
                currentFilterCategory = "Все";
            }

            saveCategories();
            renderCategoryPills();
            renderIdeas();
            if (typeof updateNodeVisibility === 'function') {
                updateNodeVisibility();
            }
            showToast(`Категория "${catName}" удалена.`);
        }

        function goToThoughtInArchive(event) {
            if (event) event.stopPropagation();
            try { SoundSynth.playClick(); } catch(e) {}

            const card = document.getElementById('oracle-card');
            if (!card) return;
            const ideaId = card.dataset.ideaId;
            if (!ideaId) return;

            // Переключаем на вкладку Архив
            const navArchiveBtn = document.getElementById('nav-archive-btn') || document.querySelector('[onclick*="archive"]');
            switchTab('archive', navArchiveBtn);

            // Сбрасываем поисковый инпут
            const searchInput = document.getElementById('search-input');
            if (searchInput) searchInput.value = "";

            // Сбрасываем фильтр категорий в "Все"
            filterCategory('Все');

            // Скроллим к карточке
            setTimeout(() => {
                const el = document.getElementById(`thought-card-${ideaId}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el.classList.add('highlight-pulse');
                    setTimeout(() => el.classList.remove('highlight-pulse'), 2000);
                }
            }, 150);
        }

        // Экспортируем функции в глобальную область видимости
        window.loadCategories = loadCategories;
        window.renderCategoryPills = renderCategoryPills;
        window.addNewCategoryPrompt = addNewCategoryPrompt;
        window.deleteCategoryPrompt = deleteCategoryPrompt;
        window.selectCategory = selectCategory;
        window.filterCategory = filterCategory;
        window.goToThoughtInArchive = goToThoughtInArchive;