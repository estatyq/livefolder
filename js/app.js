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

            selectedCategoryVal = "Проекты";
            updateProfileUI();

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
        });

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
                
                const card = document.createElement('div');
                card.className = "thought-card";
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
                    <div class="thought-text">${escapeHTML(idea.text)}</div>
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

        // ДОБАВЛЕНИЕ МЫСЛИ
        async function addThought() {
            const input = document.getElementById('thought-input');
            const text = input.value.trim();
            if (!text && !lastRecordedAudioData) return;

            let finalOutputText = text;
            if (!finalOutputText && lastRecordedAudioData) {
                finalOutputText = "🎙️ Голосовая заметка";
            }

            // Проверяем, включена ли авто-классификация
            const aiCheck = document.getElementById('ai-classify-check');
            let category = selectedCategoryVal;
            if (aiCheck && aiCheck.checked) {
                if (typeof classifyThought === 'function') {
                    category = await classifyThought(finalOutputText);
                }
            }

            const newThought = {
                id: Date.now().toString(),
                text: finalOutputText,
                category: category,
                createdAt: new Date().toISOString(),
                status: (category === 'Проекты' || category === 'Идеи' || category === 'Проект' || category === 'Идея') ? 'growing' : 'active'
            };
            if (lastRecordedAudioData) {
                newThought.audioData = lastRecordedAudioData;
            }

            ideas.push(newThought);
            input.value = "";
            
            deleteArchiveAudioPreview();
            await saveToFilesystem();
            renderIdeas();
            updateSandboxSelector();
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