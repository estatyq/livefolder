// Главный координатор жизненного цикла приложения LifeFolder

        // ИНИЦИАЛИЗАЦИЯ
        window.addEventListener('DOMContentLoaded', () => {
            // Загрузка API-ключа и модели
            geminiApiKey = localStorage.getItem('gemini_api_key') || "";
            document.getElementById('api-key-input').value = geminiApiKey;
            
            const savedModel = localStorage.getItem('gemini_api_model') || "gemini-1.5-flash";
            document.getElementById('model-select').value = savedModel;

            // Загрузка состояния чекбокса интернет-поиска
            document.getElementById('search-enable-check').checked = localStorage.getItem('gemini_use_search') === 'true';

            updateApiBadge();

            // Загрузка сохраненных идей
            const stored = localStorage.getItem('my_life_library');
            if (stored) {
                try {
                    ideas = JSON.parse(stored);
                } catch(e) {
                    ideas = [...defaultIdeas];
                }
            } else {
                ideas = [...defaultIdeas];
                localStorage.setItem('my_life_library', JSON.stringify(ideas));
            }

            renderIdeas();
            updateSandboxSelector();

            // Показ модалки приветствия (только при первом посещении)
            if (!localStorage.getItem('welcomed')) {
                document.getElementById('welcome-modal').classList.add('active');
                localStorage.setItem('welcomed', 'true');
            }

            // Обработка Ctrl+Enter в textarea
            document.getElementById('thought-input').addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key === 'Enter') {
                    addThought();
                }
            });
        });

        // ВКЛАДКИ
        function switchTab(tabId) {
            try {
                SoundSynth.playClick();
            } catch(e) {}

            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
            document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
            
            document.getElementById(`tab-${tabId}`).classList.add('active');
            
            // Находим кнопку, которая вызвала событие
            if (window.event && window.event.currentTarget) {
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
                renderFeed();
            }
        }

        // РЕНДЕРИНГ МЫСЛЕЙ
        function renderIdeas() {
            const container = document.getElementById('timeline-container');
            container.innerHTML = "";

            const filtered = ideas.filter(idea => {
                const matchesCategory = currentFilterCategory === "Все" || idea.category === currentFilterCategory;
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
                
                const isProjectOrIdea = idea.category === 'Идея' || idea.category === 'Проект';
                
                const card = document.createElement('div');
                card.className = "thought-card";
                card.innerHTML = `
                    <div class="thought-meta">
                        <div class="meta-left">
                            <span class="cat-tag" data-cat="${idea.category}">${idea.category}</span>
                            <span class="date-badge">${dateStr}</span>
                        </div>
                        <div class="card-actions" style="display: flex; gap: 0.4rem; align-items: center;">
                            <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; background: rgba(139, 92, 246, 0.1); border: 1px solid rgba(139, 92, 246, 0.3); border-radius: 4px; color: #a78bfa;" onclick="pushIdea('${idea.id}')">🌐 Пуш</button>
                            <button class="action-icon-btn delete" onclick="deleteThought('${idea.id}')">🗑️</button>
                        </div>
                    </div>
                    <div class="thought-text">${escapeHTML(idea.text)}</div>
                    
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
            return str.replace(/[&<>'"]/g, 
                tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
            );
        }

        // ДОБАВЛЕНИЕ МЫСЛИ
        async function addThought() {
            const input = document.getElementById('thought-input');
            const text = input.value.trim();
            if (!text) return;

            const newThought = {
                id: Date.now().toString(),
                text: text,
                category: selectedCategoryVal,
                createdAt: new Date().toISOString(),
                status: selectedCategoryVal === 'Идея' || selectedCategoryVal === 'Проект' ? 'growing' : 'active'
            };

            ideas.push(newThought);
            input.value = "";
            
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

        // ФИЛЬТРАЦИЯ
        function filterCategory(cat) {
            try { SoundSynth.playClick(); } catch(e) {}
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');
            currentFilterCategory = cat;
            renderIdeas();
        }

        function filterThoughts() {
            renderIdeas();
        }