// Логика Мастерской Мира (Глобальный Фид, Карта и Коллаборации)
// ==========================================

let currentFeedView = 'list';
let feedSortMode = 'likes'; // 'likes' or 'newest'
let feedSpamFilterMode = 'safe'; // 'safe', 'strict', or 'all'
let showSpamList = false; // toggling display of spam cards

// Обогащаем feedProjects географическими координатами и вакансиями/заказами
function enrichFeedProjects() {
    const locationsData = [
        {
            location: "Берлин", x: 500, y: 140,
            collaborations: [{ id: "c1", role: "UX-Дизайнер", desc: "Проработка пиксель-арт эмоций для OLED дисплея" }],
            orders: [{ id: "o1", task: "Написать прошивку для ESP32 чтения датчика влажности", budget: 100, status: "open" }]
        },
        {
            location: "Стокгольм", x: 520, y: 110,
            collaborations: [{ id: "c2", role: "PM / Проджект-менеджер", desc: "Координация запуска закрытого бета-теста на 50 пользователей" }],
            orders: [{ id: "o2", task: "Интегрировать API Stripe Connect Escrow", budget: 250, status: "open" }]
        },
        {
            location: "Санкт-Петербург", x: 560, y: 120,
            collaborations: [{ id: "c3", role: "Актер озвучивания (Баритон)", desc: "Озвучивание текстов Петра Великого (около 15 минут)" }],
            orders: [{ id: "o3", task: "Шумоочистка и монтаж аудиодорожек", budget: 50, status: "open" }]
        }
    ];

    if (typeof feedProjects !== 'undefined') {
        feedProjects.forEach((proj, idx) => {
            const loc = locationsData[idx] || {
                location: "Париж", x: 470, y: 160,
                collaborations: [{ id: "c_gen_" + idx, role: "Дизайнер", desc: "Создание брендбука проекта" }],
                orders: [{ id: "o_gen_" + idx, task: "Оптимизация рендеринга графики", budget: 120, status: "open" }]
            };
            proj.location = proj.location || loc.location;
            proj.x = proj.x || loc.x;
            proj.y = proj.y || loc.y;
            proj.collaborations = proj.collaborations || loc.collaborations;
            proj.orders = proj.orders || loc.orders;
        });
    }
}

// Запускаем обогащение при загрузке скрипта
setTimeout(enrichFeedProjects, 100);

function showToast(msg) {
    let toast = document.getElementById('main-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'main-toast';
        toast.style.position = 'fixed';
        toast.style.bottom = '2rem';
        toast.style.right = '2rem';
        toast.style.background = 'rgba(17, 24, 39, 0.9)';
        toast.style.backdropFilter = 'blur(12px)';
        toast.style.border = '1px solid rgba(139, 92, 246, 0.4)';
        toast.style.color = '#fff';
        toast.style.padding = '0.75rem 1.5rem';
        toast.style.borderRadius = '8px';
        toast.style.fontSize = '0.85rem';
        toast.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)';
        toast.style.zIndex = '9999';
        toast.style.transition = 'opacity 0.3s, transform 0.3s';
        toast.style.transform = 'translateY(20px)';
        toast.style.opacity = '0';
        document.body.appendChild(toast);
    }
    toast.innerText = msg;
    
    // Trigger animation
    setTimeout(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    }, 10);
    
    if (toast.timeoutId) {
        clearTimeout(toast.timeoutId);
    }
    
    toast.timeoutId = setTimeout(() => {
        toast.style.transform = 'translateY(20px)';
        toast.style.opacity = '0';
    }, 3000);
}

// Открыть «Мастерскую Мира» (всегда стартует с Ленты, чтобы не залипать в чатах)
function openFeed(btn) {
    switchTab('feed', btn);
    changeFeedView('list', document.getElementById('btn-feed-list'));
}

// Открыть «Сообщения» как отдельный пункт меню (мессенджер внутри вкладки фида)
function openMessages(btn) {
    switchTab('feed', btn);
    changeFeedView('chats', null);
}

function changeFeedView(view, btn) {
    try { SoundSynth.playClick(); } catch(e) {}
    currentFeedView = view;

    // Смена активных стилей кнопок меню
    const listBtn = document.getElementById('btn-feed-list');
    const mapBtn = document.getElementById('btn-feed-map');
    const collabBtn = document.getElementById('btn-feed-collab');
    const chatsBtn = document.getElementById('btn-feed-chats');

    if (listBtn && mapBtn && collabBtn) {
        const buttons = [listBtn, mapBtn, collabBtn];
        if (chatsBtn) buttons.push(chatsBtn);
        
        buttons.forEach(b => {
            b.classList.remove('active');
            b.style.background = 'transparent';
            b.style.color = 'var(--text-muted)';
        });
        if (btn) {
            btn.classList.add('active');
            btn.style.background = 'rgba(255, 255, 255, 0.08)';
            btn.style.color = '#ffffff';
        }
    }

    // Показ соответствующего блока
    const listView = document.getElementById('feed-list-view');
    const mapView = document.getElementById('feed-map-view');
    const collabView = document.getElementById('feed-collab-view');
    const chatsView = document.getElementById('feed-chats-view');

    if (listView) listView.style.display = view === 'list' ? 'block' : 'none';
    if (mapView) mapView.style.display = view === 'map' ? 'block' : 'none';
    if (collabView) collabView.style.display = view === 'collab' ? 'block' : 'none';
    if (chatsView) chatsView.style.display = view === 'chats' ? 'block' : 'none';

    // В режиме «Сообщения» прячем переключатель видов фида — мессенджер на весь экран
    const modesBar = document.getElementById('feed-modes-bar');
    if (modesBar) modesBar.style.display = (view === 'chats') ? 'none' : 'flex';

    // Скрыть popup карты при переключении вида
    const popup = document.getElementById('map-card-popup');
    if (popup) popup.style.display = 'none';

    // Запуск рендеринга
    if (view === 'list') {
        renderFeed();
    } else if (view === 'map') {
        renderWorldMap();
    } else if (view === 'collab') {
        renderCollaborations();
        updateCollabIdeaSelect();
    } else if (view === 'chats') {
        seedDefaultChats();
        renderChatList();
        if (activeChatId) {
            openChat(activeChatId);
        } else {
            document.getElementById('chat-empty-state').style.display = 'flex';
            document.getElementById('chat-active-window').style.display = 'none';
            const container = document.querySelector('.chats-container');
            if (container) container.classList.remove('chat-open');
        }
    }
}

function renderFeed() {
    const container = document.getElementById('feed-container');
    if (!container) return;
    container.innerHTML = "";

    const spamWrapper = document.getElementById('feed-spam-container-wrapper');
    const spamContainer = document.getElementById('feed-spam-container');
    const spamCountEl = document.getElementById('feed-spam-count');
    
    // Сначала обновим панель статистики синхронизации
    updateSyncPanelStats();

    if (feedProjects.length === 0) {
        container.innerHTML = `<div class="collider-placeholder" style="grid-column: 1/-1;">Мастерская пока пуста. Будьте первыми, кто опубликует идею!</div>`;
        if (spamWrapper) spamWrapper.style.display = 'none';
        return;
    }

    // Создаем копию для сортировки
    let projects = [...feedProjects];

    // Сортировка
    if (feedSortMode === 'likes') {
        projects.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else {
        // Свежие: по id в обратном порядке
        projects.sort((a, b) => b.id.localeCompare(a.id));
    }

    // Разделяем на спам (рейтинг < 0) и активные (рейтинг >= 0)
    const activeProjects = [];
    const spamProjects = [];

    projects.forEach(item => {
        if ((item.likes || 0) < 0) {
            spamProjects.push(item);
        } else {
            // Проверяем фильтры для основного списка
            if (feedSpamFilterMode === 'strict') {
                if ((item.likes || 0) >= 5) {
                    activeProjects.push(item);
                }
            } else {
                // 'safe' или 'all'
                activeProjects.push(item);
            }
        }
    });

    // Если фильтр выключен ('all'), добавляем спам обратно в основной список, а секцию спама скрываем
    let finalMainList = activeProjects;
    let finalSpamList = spamProjects;

    if (feedSpamFilterMode === 'all') {
        finalMainList = projects; // все посты
        finalSpamList = [];
    }

    // Обновляем отображение спам-секции
    if (spamWrapper && spamCountEl) {
        if (finalSpamList.length > 0) {
            spamWrapper.style.display = 'block';
            spamCountEl.innerText = finalSpamList.length;
        } else {
            spamWrapper.style.display = 'none';
        }
    }

    // Рендерим основной список
    if (finalMainList.length === 0) {
        container.innerHTML = `<div class="collider-placeholder" style="grid-column: 1/-1;">Мастерская пока пуста или все идеи скрыты фильтром. Будьте первыми, кто опубликует идею!</div>`;
    } else {
        finalMainList.forEach(item => {
            const card = createFeedCard(item);
            container.appendChild(card);
        });
    }

    // Рендерим спам-список, если он раскрыт
    if (spamContainer && showSpamList && finalSpamList.length > 0) {
        spamContainer.innerHTML = "";
        finalSpamList.forEach(item => {
            const card = createFeedCard(item, true);
            spamContainer.appendChild(card);
        });
    }
}

function createFeedCard(item, isSpam = false) {
    const card = document.createElement('div');
    card.className = "thought-card";
    
    // Определяем ранг
    const rating = item.likes || 0;
    let rankClass = "";
    let rankBadge = "";
    
    if (rating >= 15) {
        rankClass = "rank-legendary";
        rankBadge = `<span style="font-size: 0.65rem; padding: 2px 6px; background: linear-gradient(135deg, #f43f5e 0%, #eab308 100%); border-radius: 4px; color: #fff; font-weight: bold; margin-right: 4px; box-shadow: 0 0 10px rgba(244, 63, 94, 0.4);">🏆 ЛЕГЕНДА</span>`;
    } else if (rating >= 5) {
        rankClass = "rank-popular";
        rankBadge = `<span style="font-size: 0.65rem; padding: 2px 6px; background: rgba(139, 92, 246, 0.2); border: 1px solid #8b5cf6; border-radius: 4px; color: #c084fc; font-weight: bold; margin-right: 4px;">🔥 ПОПУЛЯРНОЕ</span>`;
    } else if (rating >= 2) {
        rankClass = "rank-trending";
        rankBadge = `<span style="font-size: 0.65rem; padding: 2px 6px; background: rgba(6, 182, 212, 0.2); border: 1px solid #06b6d4; border-radius: 4px; color: #67e8f9; font-weight: bold; margin-right: 4px;">📈 В ТРЕНДЕ</span>`;
    } else if (rating < 0) {
        rankClass = "rank-spam";
        rankBadge = `<span style="font-size: 0.65rem; padding: 2px 6px; background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; border-radius: 4px; color: #f87171; font-weight: bold; margin-right: 4px;">⚠️ НИЗКИЙ РЕЙТИНГ</span>`;
    }
    
    if (rankClass) {
        card.classList.add(rankClass);
    } else {
        card.style.borderColor = "rgba(139, 92, 246, 0.2)";
        card.style.background = "rgba(17, 24, 39, 0.45)";
    }
    
    card.style.position = "relative";
    card.style.overflow = "hidden";
    
    let specBadges = "";
    if (item.teamSpecs) {
        specBadges = Object.keys(item.teamSpecs).map(role => {
            const icon = role === 'designer' ? '🎨' : role === 'programmer' ? '💻' : role === 'pm' ? '📋' : role === 'marketer' ? '📢' : role === 'analyst' ? '📊' : '⚖️';
            const roleRu = role === 'designer' ? 'дизайнер' : role === 'programmer' ? 'программист' : role === 'pm' ? 'PM' : role === 'marketer' ? 'маркетолог' : role === 'analyst' ? 'аналитик' : 'юрист';
            return `<span style="font-size: 0.7rem; padding: 2px 6px; background: rgba(255,255,255,0.05); border-radius: 4px; color: var(--text-muted); margin-right: 4px; margin-bottom: 4px; display: inline-block;">${icon} ${roleRu}</span>`;
        }).join('');
    }

    let locText = item.location ? `<span style="font-size:0.75rem; color:var(--accent-emerald); margin-left:0.5rem;">📍 ${item.location}</span>` : "";

    card.innerHTML = `
        <div class="thought-meta">
            <div class="meta-left">
                <span class="cat-tag" data-cat="${item.category || 'Идея'}">${item.category || 'Идея'}</span>
                <span style="font-size: 0.75rem; color: var(--accent-purple); font-weight: 600; margin-left: 0.5rem;">${item.creator || '@аноним'}</span>
                ${locText}
            </div>
            <div class="card-actions" style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap;">
                ${rankBadge}
                <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #f43f5e; border-color: rgba(244, 63, 94, 0.3); background: rgba(244, 63, 94, 0.05); cursor: pointer;" onclick="likeFeedIdea('${item.id}')">❤️ ${item.likes || 0}</button>
                <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #f87171; border-color: rgba(239, 68, 68, 0.3); background: rgba(239, 68, 68, 0.05); cursor: pointer;" onclick="dislikeFeedIdea('${item.id}')">👎 Дизлайк</button>
                <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #3b82f6; border-color: rgba(59, 130, 246, 0.3); background: rgba(59, 130, 246, 0.05); cursor: pointer;" onclick="forkIdea('${item.id}')">📥 Fork</button>
                <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #10b981; border-color: rgba(16, 185, 129, 0.3); background: rgba(16, 185, 129, 0.05); cursor: pointer;" onclick="startChatWithAuthor('${escAttr(item.creator)}', '${escAttr(item.category || 'Идеи')}')">✉️ Личка</button>
                <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #34d399; border-color: rgba(52, 211, 153, 0.3); background: rgba(52, 211, 153, 0.05); cursor: pointer;" onclick="openProjectChannel('${escAttr(item.text)}', '${escAttr(item.creator)}')">💬 Канал</button>
                <button id="btn-comments-count-${item.id}" class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #a78bfa; border-color: rgba(139, 92, 246, 0.3); background: rgba(139, 92, 246, 0.05); cursor: pointer;" onclick="toggleComments('${item.id}')">💬 Комментарии (${item.comments ? item.comments.length : 0})</button>
            </div>
        </div>
        <div class="thought-text" style="margin-top: 0.75rem; margin-bottom: 0.75rem; color: var(--text-main); font-size: 0.9rem; line-height: 1.5;">${escapeHTML(item.text)}</div>
        
        ${specBadges ? `
            <div class="team-panel-section" style="margin-top: 0.75rem; border-top: 1px dashed var(--border-color); padding-top: 0.5rem;">
                <div style="font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.3rem;">📋 Спецификации команды:</div>
                <div style="display: flex; flex-wrap: wrap;">
                    ${specBadges}
                </div>
            </div>
        ` : ''}

        <!-- Раздел комментариев -->
        <div class="comments-section" id="comments-${item.id}" style="display: none; margin-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 0.75rem;">
            <div class="comments-list" style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 150px; overflow-y: auto; margin-bottom: 0.5rem; padding-right: 0.25rem;">
                <!-- Список комментов -->
            </div>
            <div style="display: flex; gap: 0.5rem; width: 100%;">
                <input type="text" id="comment-input-${item.id}" class="api-input" style="margin-bottom: 0; padding: 0.4rem 0.6rem; font-size: 0.8rem; flex-grow: 1;" placeholder="Написать комментарий..." onkeydown="if(event.key==='Enter') addComment('${item.id}')">
                <button class="api-save-btn" style="width: auto; padding: 0.4rem 0.8rem; font-size: 0.8rem;" onclick="addComment('${item.id}')">Отправить</button>
            </div>
        </div>
    `;
    return card;
}

function renderWorldMap() {
    const svg = document.getElementById('world-map-svg');
    const markersGroup = document.getElementById('map-markers');
    const connectionsGroup = document.getElementById('map-connections');
    if (!svg || !markersGroup || !connectionsGroup) return;

    markersGroup.innerHTML = "";
    connectionsGroup.innerHTML = "";

    // Отрисовка упругих связей-синапсов между ближайшими идеями на карте
    for (let i = 0; i < feedProjects.length; i++) {
        for (let j = i + 1; j < feedProjects.length; j++) {
            const p1 = feedProjects[i];
            const p2 = feedProjects[j];
            if (p1.x && p1.y && p2.x && p2.y) {
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                // Соединяем линией, если расстояние меньше 300px
                if (dist < 300) {
                    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
                    line.setAttribute("x1", p1.x);
                    line.setAttribute("y1", p1.y);
                    line.setAttribute("x2", p2.x);
                    line.setAttribute("y2", p2.y);
                    line.setAttribute("stroke", "rgba(139, 92, 246, 0.12)");
                    connectionsGroup.appendChild(line);
                }
            }
        }
    }

    // Отрисовка маркеров проектов
    feedProjects.forEach(item => {
        if (!item.x || !item.y) return;

        const color = categoryColors[item.category] || "#10b981";

        // Группа маркера
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "map-marker-node");
        g.setAttribute("style", `color: ${color};`);
        g.onclick = () => showMapPopup(item.id);

        // Всплывающая подсказка-текст при наведении на маркер в SVG
        const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
        title.textContent = `${item.creator}: ${item.text.substring(0, 40)}... (📍 ${item.location})`;
        g.appendChild(title);

        // Пульсирующее внешнее кольцо (нативная SMIL-анимация)
        const pulse = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        pulse.setAttribute("cx", item.x);
        pulse.setAttribute("cy", item.y);
        pulse.setAttribute("r", "4");
        pulse.setAttribute("fill", "none");
        pulse.setAttribute("stroke", color);
        pulse.setAttribute("stroke-width", "1.5");

        const animRadius = document.createElementNS("http://www.w3.org/2000/svg", "animate");
        animRadius.setAttribute("attributeName", "r");
        animRadius.setAttribute("from", "4");
        animRadius.setAttribute("to", "24");
        animRadius.setAttribute("dur", "2.5s");
        animRadius.setAttribute("repeatCount", "indefinite");
        pulse.appendChild(animRadius);

        const animOpacity = document.createElementNS("http://www.w3.org/2000/svg", "animate");
        animOpacity.setAttribute("attributeName", "opacity");
        animOpacity.setAttribute("from", "0.9");
        animOpacity.setAttribute("to", "0");
        animOpacity.setAttribute("dur", "2.5s");
        animOpacity.setAttribute("repeatCount", "indefinite");
        pulse.appendChild(animOpacity);

        g.appendChild(pulse);

        // Внешнее кольцо подсветки
        const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        ring.setAttribute("cx", item.x);
        ring.setAttribute("cy", item.y);
        ring.setAttribute("r", "8");
        ring.setAttribute("fill", "rgba(0,0,0,0.4)");
        ring.setAttribute("stroke", color);
        ring.setAttribute("stroke-width", "2");
        g.appendChild(ring);

        // Ядро маркера
        const core = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        core.setAttribute("cx", item.x);
        core.setAttribute("cy", item.y);
        core.setAttribute("r", "4");
        core.setAttribute("fill", color);
        g.appendChild(core);

        markersGroup.appendChild(g);
    });
}

function showMapPopup(id) {
    const item = feedProjects.find(p => p.id === id);
    if (!item) return;

    try { SoundSynth.playWoosh(); } catch(e) {}

    const popup = document.getElementById('map-card-popup');
    const badge = document.getElementById('map-popup-badge');
    const location = document.getElementById('map-popup-location');
    const creator = document.getElementById('map-popup-creator');
    const text = document.getElementById('map-popup-text');
    const likeBtn = document.getElementById('map-popup-like');
    const forkBtn = document.getElementById('map-popup-fork');

    if (popup && badge && location && creator && text && likeBtn && forkBtn) {
        badge.innerText = item.category || "Проекты";
        badge.setAttribute("data-cat", item.category || "Проекты");
        location.innerText = `📍 ${item.location || 'Силиконовая Долина'}`;
        creator.innerText = item.creator || "@аноним";
        text.innerText = item.text;

        likeBtn.innerText = `❤️ ${item.likes || 0}`;
        likeBtn.onclick = () => {
            likeFeedIdea(item.id);
            likeBtn.innerText = `❤️ ${item.likes || 0}`;
        };

        forkBtn.onclick = () => {
            forkIdea(item.id);
        };

        popup.style.display = "block";
    }
}

function renderCollaborations() {
    const list = document.getElementById('collab-list');
    if (!list) return;
    list.innerHTML = "";

    let hasCollabs = false;

    feedProjects.forEach(item => {
        // Рендерим коллаборации (поиск партнеров)
        if (item.collaborations && item.collaborations.length > 0) {
            item.collaborations.forEach(collab => {
                hasCollabs = true;
                const card = document.createElement('div');
                card.className = "collab-card";
                card.style.position = "relative";
                card.innerHTML = `
                    <div class="collab-header">
                        <span style="color: var(--accent-purple); font-weight: 700;">🤝 ПОИСК СОАВТОРА</span>
                        <span style="color: var(--text-muted);">📍 ${item.location || 'Удаленно'}</span>
                    </div>
                    <div style="font-size: 0.75rem; color: var(--accent-emerald); font-weight: 600;">
                        Проект: "${escapeHTML(item.text.substring(0, 70))}..." (от ${item.creator})
                    </div>
                    <div class="collab-body">
                        <strong>Ищем роль: ${escapeHTML(collab.role)}</strong><br>
                        ${escapeHTML(collab.desc)}
                    </div>
                    <div class="collab-footer" style="display: flex; gap: 0.5rem; justify-content: flex-end; align-items: center;">
                        <span style="font-size: 0.75rem; color: var(--text-muted); margin-right: auto;">Условия: Доля в стартапе</span>
                        <button class="collab-apply-btn" style="background: rgba(139, 92, 246, 0.15); border-color: rgba(139, 92, 246, 0.4); color: #a78bfa;" onclick="startChatWithAuthor('${escAttr(item.creator)}', 'Соавторство')">✉️ Чат</button>
                        <button class="collab-apply-btn" onclick="applyForCollab('${item.id}', '${collab.id}')">Вступить в команду</button>
                    </div>
                `;
                list.appendChild(card);
            });
        }

        // Рендерим заказы / гиги (задачи с бюджетом)
        if (item.orders && item.orders.length > 0) {
            item.orders.forEach(order => {
                hasCollabs = true;
                const card = document.createElement('div');
                card.className = "collab-card type-order";
                const isClosed = order.status === 'closed';
                card.innerHTML = `
                    <div class="collab-header">
                        <span style="color: var(--accent-gold); font-weight: 700;">💼 ТЕНДЕР / ЗАКАЗ</span>
                        <span style="color: var(--text-muted);">📍 ${item.location || 'Удаленно'}</span>
                    </div>
                    <div style="font-size: 0.75rem; color: var(--accent-emerald); font-weight: 600;">
                        К проекту: "${escapeHTML(item.text.substring(0, 70))}..." (от ${item.creator})
                    </div>
                    <div class="collab-body">
                        <strong>Задача: ${escapeHTML(order.task)}</strong>
                    </div>
                    <div class="collab-footer" style="display: flex; gap: 0.5rem; justify-content: flex-end; align-items: center;">
                        <div class="budget-badge" style="margin-right: auto;">💰 $${order.budget} USD</div>
                        <button class="collab-apply-btn btn-order" style="background: rgba(139, 92, 246, 0.15); border-color: rgba(139, 92, 246, 0.4); color: #a78bfa;" onclick="startChatWithAuthor('${escAttr(item.creator)}', 'Заказ')">✉️ Чат</button>
                        <button class="collab-apply-btn btn-order" ${isClosed ? 'disabled style="background: rgba(255,255,255,0.05); color: var(--text-muted); border-color: transparent;"' : ''} onclick="executeOrderContract('${item.id}', '${order.id}')">
                            ${isClosed ? '🔒 Выполнен' : '⚡ Взять заказ'}
                        </button>
                    </div>
                `;
                list.appendChild(card);
            });
        }
    });

    if (!hasCollabs) {
        list.innerHTML = `<div class="collider-placeholder">На данный момент нет открытых заказов или предложений о соавторстве.</div>`;
    }
}

function applyForCollab(projId, collabId) {
    const item = feedProjects.find(p => p.id === projId);
    if (!item) return;
    const collab = item.collaborations.find(c => c.id === collabId);
    if (!collab) return;

    try { SoundSynth.playChime(); } catch(e) {}
    showToast(`🤝 Вы успешно отправили заявку на роль ${collab.role} автору ${item.creator}!`);
}

function executeOrderContract(projId, orderId) {
    const item = feedProjects.find(p => p.id === projId);
    if (!item) return;
    const order = item.orders.find(o => o.id === orderId);
    if (!order) return;

    try { SoundSynth.playCharge(); } catch(e) {}
    showToast(`⚡ Инициализация безопасной сделки Escrow для задачи: "${order.task}"...`);

    setTimeout(() => {
        order.status = 'closed';
        try { SoundSynth.playChime(); } catch(e) {}
        showToast(`🎉 Контракт успешно закрыт! На ваш счет условно зачислено $${order.budget} USD.`);
        renderCollaborations();
    }, 1500);
}

function toggleBudgetField(val) {
    const container = document.getElementById('collab-budget-container');
    if (container) {
        container.style.display = val === 'order' ? 'block' : 'none';
    }
}

function updateCollabIdeaSelect() {
    const select = document.getElementById('collab-idea-select');
    if (!select) return;
    select.innerHTML = "";

    if (ideas.length === 0) {
        const opt = document.createElement('option');
        opt.text = "Нет сохраненных мыслей в архиве";
        select.appendChild(opt);
        return;
    }

    ideas.forEach(idea => {
        const opt = document.createElement('option');
        opt.value = idea.id;
        opt.text = `[${idea.category}] ${idea.text.substring(0, 50)}...`;
        select.appendChild(opt);
    });
}

function publishCollabOrder() {
    const select = document.getElementById('collab-idea-select');
    const typeSelect = document.getElementById('collab-type-select');
    const roleInput = document.getElementById('collab-role-input');
    const budgetInput = document.getElementById('collab-budget-input');

    if (!select || !typeSelect || !roleInput) return;

    const ideaId = select.value;
    const type = typeSelect.value;
    const role = roleInput.value.trim();

    if (!ideaId || !role) {
        showToast("⚠️ Пожалуйста, выберите мысль и заполните роль/специализацию!");
        return;
    }

    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;

    try { SoundSynth.playCharge(); } catch(e) {}
    
    // Создаем карточку в Мастерской, если ее там еще нет
    let feedItem = feedProjects.find(p => p.originalId === ideaId || (p.text === idea.text && p.creator === "@вы"));
    
    if (!feedItem) {
        const mapLocations = [
            { location: "Москва", x: 580, y: 130 },
            { location: "Силиконовая Долина", x: 140, y: 180 },
            { location: "Лондон", x: 460, y: 130 },
            { location: "Сидней", x: 860, y: 400 },
            { location: "Сеул", x: 800, y: 190 }
        ];
        const rLoc = mapLocations[Math.floor(Math.random() * mapLocations.length)];
        
        feedItem = {
            id: "feed-" + Date.now(),
            originalId: ideaId,
            text: idea.text,
            category: idea.category || "Проекты",
            creator: "@вы",
            likes: 0,
            location: rLoc.location,
            x: rLoc.x,
            y: rLoc.y,
            collaborations: [],
            orders: [],
            teamSpecs: idea.teamSpecs ? JSON.parse(JSON.stringify(idea.teamSpecs)) : {}
        };
        feedProjects.unshift(feedItem);
    }

    // Добавляем коллаборацию или заказ
    if (type === 'collab') {
        feedItem.collaborations.push({
            id: "c-user-" + Date.now(),
            role: role,
            desc: `Поиск соавтора для совместной разработки и реализации проекта.`
        });
        showToast("🤝 Вакансия соавтора успешно размещена в Мастерской!");
    } else {
        const budget = parseInt(budgetInput.value) || 100;
        feedItem.orders.push({
            id: "o-user-" + Date.now(),
            task: role,
            budget: budget,
            status: "open"
        });
        showToast(`💼 Заказ с бюджетом $${budget} опубликован в тендерной секции!`);
    }

    // Сбросить поля формы
    roleInput.value = "";
    budgetInput.value = "";

    // Перерендерить вкладку соавторства
    renderCollaborations();
}

function likeFeedIdea(id) {
    let likedIds = [];
    try {
        likedIds = JSON.parse(localStorage.getItem('life_folder_liked_ids') || '[]');
    } catch(e) {
        likedIds = [];
    }
    
    if (likedIds.includes(id)) {
        showToast("❤️ Вы уже поставили лайк этому проекту!");
        return;
    }

    const item = feedProjects.find(p => p.id === id);
    if (item) {
        item.likes = (item.likes || 0) + 1;
        likedIds.push(id);
        localStorage.setItem('life_folder_liked_ids', JSON.stringify(likedIds));
        
        try { SoundSynth.playClick(); } catch(e) {}
        if (currentFeedView === 'list') renderFeed();
        else if (currentFeedView === 'map') {
            const popup = document.getElementById('map-card-popup');
            if (popup && popup.style.display === 'block') {
                const likeBtn = document.getElementById('map-popup-like');
                if (likeBtn) likeBtn.innerText = `❤️ ${item.likes || 0}`;
            }
        }
        showToast("🎉 Спасибо за поддержку проекта!");
    }
}

function forkIdea(id) {
    const item = feedProjects.find(p => p.id === id);
    if (!item) return;

    const newIdea = {
        id: "forked-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        text: `[Fork с Мастерской Мира от ${item.creator}] ${item.text}`,
        category: item.category || "Проекты",
        createdAt: new Date().toISOString(),
        status: "active",
        teamSpecs: item.teamSpecs ? JSON.parse(JSON.stringify(item.teamSpecs)) : {}
    };

    ideas.push(newIdea);
    try { SoundSynth.playChime(); } catch(e) {}
    saveToLocalStorage();
    saveToFilesystem();
    renderIdeas();
    updateSandboxSelector();
    showToast(`📥 Успешно склонировано (Fork) от ${item.creator}!`);
}

let pendingPushIdeaId = null;

function pushIdea(id) {
    const idea = ideas.find(i => i.id === id);
    if (!idea) return;

    const creatorNick = profile.nickname || "@вы";
    const exists = feedProjects.some(p => p.originalId === id || (p.text === idea.text && p.creator === creatorNick));
    if (exists) {
        showToast("💡 Эта мысль уже опубликована в Мастерской Мира!");
        return;
    }

    pendingPushIdeaId = id;
    const modal = document.getElementById('push-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closePushModal() {
    const modal = document.getElementById('push-modal');
    if (modal) {
        modal.classList.remove('active');
    }
    pendingPushIdeaId = null;
}

function confirmPushIdea() {
    if (!pendingPushIdeaId) return;
    
    const idea = ideas.find(i => i.id === pendingPushIdeaId);
    if (!idea) {
        closePushModal();
        return;
    }
    
    const catSelect = document.getElementById('push-category');
    const locSelect = document.getElementById('push-location');
    if (!catSelect || !locSelect) return;
    
    const category = catSelect.value;
    const locVal = locSelect.value;
    const parts = locVal.split('|');
    const locationName = parts[0];
    const x = parseInt(parts[1]) || 500;
    const y = parseInt(parts[2]) || 150;
    
    try { SoundSynth.playCharge(); } catch(e) {}
    showToast("🚀 Публикация идеи в Мастерскую Мира...");
    
    setTimeout(() => {
        const creatorNick = profile.nickname || "@вы";
        const newFeedItem = {
            id: "feed-" + Date.now(),
            originalId: pendingPushIdeaId,
            text: idea.text,
            category: category,
            creator: creatorNick,
            likes: 0,
            location: locationName,
            x: x,
            y: y,
            collaborations: [
                { id: "c-gen-" + Date.now(), role: "Соавтор / Партнер", desc: "Развитие и доработка концепции совместно" }
            ],
            orders: [
                { id: "o-gen-" + Date.now(), task: "Собрать рабочий прототип в Sandbox", budget: 150, status: "open" }
            ],
            teamSpecs: idea.teamSpecs ? JSON.parse(JSON.stringify(idea.teamSpecs)) : {}
        };
        
        feedProjects.unshift(newFeedItem);
        try { SoundSynth.playChime(); } catch(e) {}
        showToast("🎉 Успешно опубликовано!");
        closePushModal();
        
        if (currentFeedView === 'list') renderFeed();
        else if (currentFeedView === 'map') renderWorldMap();
        else if (currentFeedView === 'collab') renderCollaborations();
    }, 1000);
}

// --- МЕССЕНДЖЕР И ЧАТ-ЛОГИКА ---

let activeChatId = null;

function seedDefaultChats() {
    if (chats.length === 0) {
        chats = [
            {
                id: "@artem_iot",
                name: "@artem_iot",
                avatar: "💻",
                messages: [
                    { sender: "@artem_iot", text: "Привет! Видел твою идею умной теплицы на ESP32. Могу помочь с кастомной платой.", timestamp: "10:15" }
                ]
            },
            {
                id: "@sveta_games",
                name: "@sveta_games",
                avatar: "🎮",
                messages: [
                    { sender: "@sveta_games", text: "Привет! Ищу геймдизайнера для инди-RPG проекта. Интересно поработать?", timestamp: "Вчера" }
                ]
            },
            {
                id: "#умная_теплица",
                name: "#умная_теплица",
                avatar: "🌱",
                messages: [
                    { sender: "@artem_iot", text: "Всем привет! Это канал обсуждения проекта Умная Теплица. Задавайте вопросы по железу и софту.", timestamp: "10:00" },
                    { sender: "@misha_dev", text: "А какое реле используется для управления помпой?", timestamp: "10:05" }
                ]
            },
            {
                id: "#инди_rpg",
                name: "#инди_rpg",
                avatar: "⚔️",
                messages: [
                    { sender: "@sveta_games", text: "Канал для разработчиков инди-RPG. Обсуждаем сценарий и левел-дизайн.", timestamp: "Вчера" }
                ]
            }
        ];
    } else {
        if (!chats.some(c => c.id === "#умная_теплица")) {
            chats.push({
                id: "#умная_теплица",
                name: "#умная_теплица",
                avatar: "🌱",
                messages: [
                    { sender: "@artem_iot", text: "Всем привет! Это канал обсуждения проекта Умная Теплица. Задавайте вопросы по железу и софту.", timestamp: "10:00" }
                ]
            });
        }
        if (!chats.some(c => c.id === "#инди_rpg")) {
            chats.push({
                id: "#инди_rpg",
                name: "#инди_rpg",
                avatar: "⚔️",
                messages: [
                    { sender: "@sveta_games", text: "Канал для разработчиков инди-RPG. Обсуждаем сценарий и левел-дизайн.", timestamp: "Вчера" }
                ]
            });
        }
    }
}

function startChatWithAuthor(creator, topic) {
    if (creator === "@вы" || creator === profile.nickname) {
        showToast("💡 Вы не можете начать чат сами с собой!");
        return;
    }
    
    // Switch view to chats first
    switchTab('feed', document.querySelector('[onclick*="feed"]'));
    changeFeedView('chats', document.getElementById('btn-feed-chats'));
    
    let chat = chats.find(c => c.id === creator);
    if (!chat) {
        const avatars = ["🎮", "💻", "🎨", "🚀", "💡", "🧠", "🔮", "✨"];
        const avatar = avatars[Math.floor(Math.random() * avatars.length)];
        
        chat = {
            id: creator,
            name: creator,
            avatar: avatar,
            messages: [
                {
                    sender: creator,
                    text: `Привет! Я автор публикации в категории "${topic}". Рад познакомиться!`,
                    timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
                }
            ]
        };
        chats.push(chat);
        saveToLocalStorage();
        saveToFilesystem();
    }
    
    openChat(creator);
}

function openChat(chatId) {
    activeChatId = chatId;
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;
    
    document.getElementById('chat-header-avatar').innerText = chat.avatar || "👤";
    document.getElementById('chat-header-name').innerText = chat.name;
    
    document.getElementById('chat-empty-state').style.display = 'none';
    document.getElementById('chat-active-window').style.display = 'flex';
    
    const container = document.querySelector('.chats-container');
    if (container) {
        container.classList.add('chat-open');
    }
    
    // Показываем контекст идеи, если это канал проекта
    const contextContainer = document.getElementById('chat-context-idea-container');
    const contextCard = document.getElementById('chat-context-idea-card');
    
    // Пытаемся найти соответствующий проект в Мастерской
    const cleanId = chatId.replace("#", "").toLowerCase();
    const relatedFeedProject = feedProjects.find(p => p.text.toLowerCase().substring(0, 15).replace(/\s+/g, "_").replace(/[^\w]/g, "") === cleanId || p.creator.toLowerCase() === chatId.toLowerCase());
    
    if (relatedFeedProject && contextContainer && contextCard) {
        contextContainer.style.display = 'block';
        contextCard.innerHTML = `
            <div style="font-weight: 700; color: #fff;">${escapeHTML(relatedFeedProject.creator)}</div>
            <div style="color: var(--text-muted); margin-top: 0.15rem;">${escapeHTML(relatedFeedProject.text.substring(0, 50))}...</div>
        `;
        contextCard.onclick = () => {
            switchTab('feed', document.querySelector('[onclick*="feed"]'));
            changeFeedView('list', document.getElementById('btn-feed-list'));
            // Скроллим к карточке
            const el = document.getElementById(`btn-comments-count-${relatedFeedProject.id}`);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
        };
    } else if (contextContainer) {
        contextContainer.style.display = 'none';
    }
    
    renderChatMessages();
    renderChatList();
    updateChatRecommendations();
}

function closeActiveChat() {
    activeChatId = null;
    const container = document.querySelector('.chats-container');
    if (container) {
        container.classList.remove('chat-open');
    }
    renderChatList();
}

function renderChatList() {
    const directContainer = document.getElementById('direct-chats-list');
    const channelsContainer = document.getElementById('channels-list');
    if (!directContainer || !channelsContainer) return;
    
    directContainer.innerHTML = "";
    channelsContainer.innerHTML = "";
    
    chats.forEach(chat => {
        const item = document.createElement('div');
        item.className = `chat-list-item ${activeChatId === chat.id ? 'active' : ''}`;
        
        const lastMsg = chat.messages[chat.messages.length - 1];
        const lastMsgText = lastMsg ? lastMsg.text : "";
        const lastMsgTime = lastMsg ? lastMsg.timestamp : "";
        const isSent = lastMsg && (lastMsg.sender === "@вы" || lastMsg.sender === profile.nickname);
        
        item.innerHTML = `
            <span style="font-size: 1.5rem;">${chat.avatar || '👤'}</span>
            <div style="flex-grow: 1; min-width: 0;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.15rem;">
                    <span style="font-weight: 600; font-size: 0.85rem; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${chat.name}</span>
                    <span style="font-size: 0.65rem; color: var(--text-muted);">${lastMsgTime}</span>
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${isSent ? 'Вы: ' : ''}${escapeHTML(lastMsgText)}
                </div>
            </div>
        `;
        item.onclick = () => openChat(chat.id);
        
        if (chat.id.startsWith('#')) {
            channelsContainer.appendChild(item);
        } else {
            directContainer.appendChild(item);
        }
    });
}

function renderChatMessages() {
    const container = document.getElementById('chat-messages-container');
    if (!container) return;
    container.innerHTML = "";
    
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) return;
    
    chat.messages.forEach(msg => {
        const bubble = document.createElement('div');
        const isSent = msg.sender === "@вы" || msg.sender === profile.nickname;
        bubble.className = `chat-bubble ${isSent ? 'sent' : 'received'}`;
        
        if (msg.audioData) {
            if (msg.audioData === "tts") {
                bubble.innerHTML = `
                    <div style="font-size: 0.75rem; opacity: 0.8; margin-bottom: 0.35rem; display: flex; align-items: center; gap: 0.25rem;">🎤 Голосовое сообщение (ИИ)</div>
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                        <button class="filter-btn" style="padding: 4px 10px; font-size: 0.75rem; color: var(--accent-purple); border-color: rgba(139,92,246,0.4); background: rgba(139, 92, 246, 0.05);" onclick="playTtsMessage(this, '${escAttr(msg.text)}')">▶️ Слушать</button>
                        <span style="font-size: 0.65rem; color: var(--text-muted);">0:05</span>
                    </div>
                    <button class="chat-transcribe-btn" onclick="toggleTranscription(this)">[A] Текст</button>
                    <div class="chat-transcription-container" style="display: none;">${escapeHTML(msg.text)}</div>
                    <div style="font-size: 0.6rem; text-align: right; margin-top: 0.35rem; opacity: 0.6;">${msg.timestamp}</div>
                `;
            } else {
                let transHtml = "";
                if (msg.transcription) {
                    transHtml = `
                        <button class="chat-transcribe-btn" onclick="toggleTranscription(this)">[A] Текст</button>
                        <div class="chat-transcription-container" style="display: none;">${escapeHTML(msg.transcription)}</div>
                    `;
                }
                bubble.innerHTML = `
                    <div style="font-size: 0.75rem; opacity: 0.8; margin-bottom: 0.35rem; display: flex; align-items: center; gap: 0.25rem;">🎤 Голосовое сообщение</div>
                    <audio src="${msg.audioData}" controls style="width: 100%; height: 32px; max-width: 200px; min-width: 150px;"></audio>
                    ${transHtml}
                    <div style="font-size: 0.6rem; text-align: right; margin-top: 0.35rem; opacity: 0.6;">${msg.timestamp}</div>
                `;
            }
        } else if (msg.attachedIdea) {
            bubble.innerHTML = `
                <div style="font-size: 0.75rem; opacity: 0.8; margin-bottom: 0.35rem;">📎 Прикреплена идея:</div>
                <div class="chat-attached-idea-card" onclick="viewAttachedIdea('${msg.attachedIdea.id}')">
                    <div style="font-weight: 700; color: #a78bfa; font-size: 0.75rem;">💡 ${escapeHTML(msg.attachedIdea.category || 'Идея')}</div>
                    <div style="font-size: 0.7rem; color: #fff; margin-top: 0.15rem; white-space: pre-wrap; line-height: 1.3;">${escapeHTML(msg.attachedIdea.text)}</div>
                </div>
                <div style="font-size: 0.6rem; text-align: right; margin-top: 0.35rem; opacity: 0.6;">${msg.timestamp}</div>
            `;
        } else {
            bubble.innerHTML = `
                <div>${escapeHTML(msg.text)}</div>
                <div style="font-size: 0.6rem; text-align: right; margin-top: 0.25rem; opacity: 0.6;">${msg.timestamp}</div>
            `;
        }
        container.appendChild(bubble);
    });
    
    container.scrollTop = container.scrollHeight;
}

function sendChatMessage() {
    const input = document.getElementById('chat-message-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) return;
    
    const now = new Date();
    const timestamp = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    
    const userMsg = {
        sender: "@вы",
        text: text,
        timestamp: timestamp
    };
    chat.messages.push(userMsg);
    
    input.value = "";
    
    renderChatMessages();
    renderChatList();
    saveToLocalStorage();
    saveToFilesystem();
    
    try { SoundSynth.playClick(); } catch(e) {}
    
    simulateChatResponse(chat.id, text);
    updateChatRecommendations();
}

function simulateChatResponse(chatId, text, attachedIdeaObj = null) {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;
    
    let responseText = "";
    const lowerText = text.toLowerCase();
    
    if (attachedIdeaObj) {
        if (chatId === "@artem_iot" || chatId === "#умная_теплица") {
            responseText = `Ого, твоя идея "${attachedIdeaObj.category}: ${attachedIdeaObj.text.substring(0, 25)}..." звучит очень круто! По железу: мы можем взять ESP32-WROOM, развести плату в EasyEDA и заказать прототип. Я помогу настроить OTA-обновления и написать драйверы. Что думаешь?`;
        } else if (chatId === "@sveta_games" || chatId === "#инди_rpg") {
            responseText = `Интересно! Концепт "${attachedIdeaObj.text.substring(0, 30)}..." отлично ложится на дизайн-документ (GDD) нашей RPG. Можем внедрить это как отдельную механику или квест. Можешь расписать ТЗ подробнее?`;
        } else {
            responseText = `Ух ты! Идея "${attachedIdeaObj.text.substring(0, 30)}..." выглядит очень перспективно. Давай обсудим, как мы можем интегрировать её и сделать форк в Коллайдер.`;
        }
    } else if (text === "[Голосовое сообщение]") {
        responseText = "Голосовое прослушал! 👍 Отличная мысль. К сожалению, я сейчас в шумном месте и не могу наговорить ответ, но идея рабочая. Давай зафиксируем её текстом или прикрепим карточку идеи?";
    } else {
        if (chatId.startsWith('#')) {
            // Реакция в общем канале проекта
            const bots = ["@artem_iot", "@sveta_games", "@misha_dev", "@lisa_design"];
            const randomBot = bots[Math.floor(Math.random() * bots.length)];
            
            if (lowerText.includes("привет") || lowerText.includes("всем")) {
                responseText = `Привет! Рад видеть тебя в канале! Что новенького по разработке?`;
            } else if (lowerText.includes("код") || lowerText.includes("ошибк") || lowerText.includes("баг")) {
                responseText = `О, скинь стек ошибки. Я посмотрю, может в конфигурации библиотек дело.`;
            } else {
                responseText = `Согласен, хорошая тема. Давайте обсудим детальнее на следующем созвоне.`;
            }
            
            setTimeout(() => {
                const replyTime = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
                chat.messages.push({
                    sender: randomBot,
                    text: responseText,
                    timestamp: replyTime
                });
                
                if (activeChatId === chatId) {
                    renderChatMessages();
                    try { SoundSynth.playChime(); } catch(e) {}
                } else {
                    showToast(`💬 Новое в канале ${chatId}`);
                }
                
                renderChatList();
                saveToLocalStorage();
                saveToFilesystem();
            }, 1500 + Math.random() * 1500);
            return;
        }

        // Direct chats responses
        if (chatId === "@artem_iot") {
            if (lowerText.includes("esp32") || lowerText.includes("плата") || lowerText.includes("датчик") || lowerText.includes("прошивк")) {
                responseText = "Да, я как раз программировал недавно ESP32-S3 для умного дома. Могу скинуть схуму разводки в EasyEDA и код прошивки, если хочешь.";
            } else if (lowerText.includes("привет") || lowerText.includes("здравствуй") || lowerText.includes("здаров")) {
                responseText = "Привет! Как твои проекты? Нужна помощь в схемотехнике или коде для микроконтроллеров?";
            } else if (lowerText.includes("цена") || lowerText.includes("стоимост") || lowerText.includes("бюджет")) {
                responseText = "По цене договоримся, я обычно беру недорого, особенно для открытых проектов. Главное — интересная задача!";
            } else {
                responseText = "Здорово! Кстати, я сейчас тестирую новый датчик CO2. Если хочешь, можем объединить усилия и сделать классный девайс.";
            }
        } else if (chatId === "@sveta_games") {
            if (lowerText.includes("игра") || lowerText.includes("rpg") || lowerText.includes("разработк")) {
                responseText = "Да, мы делаем игру на Godot 4. Сейчас пишем сценарий и рисуем концепт-арты. Ты в каком жанре любишь работать?";
            } else if (lowerText.includes("привет") || lowerText.includes("здравствуй") || lowerText.includes("здаров")) {
                responseText = "Привет! Рада общению. Расскажи, какими игровыми проектами сейчас занимаешься?";
            } else if (lowerText.includes("услови") || lowerText.includes("доля") || lowerText.includes("оплат")) {
                responseText = "Мы работаем на энтузиазме за долю от продаж (RevShare), но если найдем инвестора или запустим Kickstarter, будет полноценная оплата.";
            } else {
                responseText = "Интересная мысль! Я запишу это в наш игровой дизайн-документ (GDD). Давай обсудим созвон в Discord на выходных?";
            }
        } else {
            if (lowerText.includes("привет") || lowerText.includes("здравствуй") || lowerText.includes("здаров")) {
                responseText = `Привет! Спасибо за интерес к моей публикации. Буду рад обсудить сотрудничество по этому направлению!`;
            } else if (lowerText.includes("контракт") || lowerText.includes("заказ") || lowerText.includes("работ") || lowerText.includes("услови")) {
                responseText = `Отлично, давай обсудим детали работы. Напиши подробное ТЗ или пришли ссылку на спецификацию из Коллайдера.`;
            } else {
                responseText = `Звучит супер! Давай я подумаю над этим и отвечу чуть позже, когда буду у компьютера.`;
            }
        }
    }
    
    setTimeout(() => {
        const replyTime = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        const shouldBeVoice = (text === "[Голосовое сообщение]" || Math.random() < 0.35);
        const botMsg = {
            sender: chatId,
            text: responseText,
            timestamp: replyTime
        };
        if (shouldBeVoice) {
            botMsg.audioData = "tts";
        }
        chat.messages.push(botMsg);
        
        if (activeChatId === chatId) {
            renderChatMessages();
            try { SoundSynth.playChime(); } catch(e) {}
        } else {
            showToast(`💬 Новое сообщение от ${chatId}`);
        }
        
        renderChatList();
        saveToLocalStorage();
        saveToFilesystem();
    }, 2000 + Math.random() * 1500);
}

// --- НОВЫЙ ФУНКЦИОНАЛ: КАНАЛЫ, СИНХРОНИЗАЦИЯ, РЕКОМЕНДАЦИИ И ГОЛОСОВЫЕ ---

function openProjectChannel(text, creator) {
    const channelName = "#" + text.trim().toLowerCase().substring(0, 15).replace(/\s+/g, "_").replace(/[^\wа-яё#]/g, "");
    let channel = chats.find(c => c.id === channelName);
    if (!channel) {
        channel = {
            id: channelName,
            name: channelName,
            avatar: "🌐",
            messages: [
                { sender: creator, text: `Привет! Я создал этот канал для обсуждения проекта "${text}". Присоединяйтесь к разработке!`, timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) }
            ]
        };
        chats.push(channel);
        saveToLocalStorage();
        saveToFilesystem();
    }
    
    switchTab('feed', document.querySelector('[onclick*="feed"]'));
    changeFeedView('chats', document.getElementById('btn-feed-chats'));
    openChat(channelName);
}

function toggleChatRecommendations() {
    try { SoundSynth.playClick(); } catch(e) {}
    const pane = document.getElementById('chat-recommendations-pane');
    if (!pane) return;
    
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
        pane.classList.toggle('active');
    } else {
        if (pane.style.display === 'none') {
            pane.style.display = 'flex';
        } else {
            pane.style.display = 'none';
        }
    }
}

function updateChatRecommendations() {
    const list = document.getElementById('chat-recommendations-list');
    if (!list) return;
    list.innerHTML = "";
    
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) return;
    
    // Собираем ключевые слова из последних 3 сообщений диалога
    const recentMessagesText = chat.messages.slice(-3).map(m => m.text).join(" ").toLowerCase();
    
    // Ключевые слова для поиска связей
    const keywords = ["esp32", "godot", "дизайн", "здоровье", "теплица", "rpg", "игра", "веб", "сайт", "приложение", "умный", "плата", "сценарий", "программ", "схем"];
    const foundKeywords = keywords.filter(word => recentMessagesText.includes(word) || chat.name.toLowerCase().includes(word));
    
    // Ищем подходящие идеи из архива пользователя
    const matchedIdeas = ideas.filter(idea => {
        const text = idea.text.toLowerCase();
        return foundKeywords.some(kw => text.includes(kw));
    }).slice(0, 3); // Показываем максимум 3
    
    if (matchedIdeas.length === 0) {
        list.innerHTML = `<div style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">Идеи не найдены. Обсудите тему (например, ESP32 или Godot) или прикрепите идею вручную.</div>`;
        return;
    }
    
    matchedIdeas.forEach(idea => {
        const item = document.createElement('div');
        item.style.background = "rgba(255, 255, 255, 0.03)";
        item.style.border = "1px solid rgba(255,255,255,0.06)";
        item.style.borderRadius = "8px";
        item.style.padding = "0.5rem";
        item.style.fontSize = "0.75rem";
        item.style.display = "flex";
        item.style.flexDirection = "column";
        item.style.gap = "0.25rem";
        
        item.innerHTML = `
            <div style="font-weight: 600; color: var(--accent-purple);">${idea.category}</div>
            <div style="color: var(--text-muted); text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${escapeHTML(idea.text)}</div>
            <button class="filter-btn" style="padding: 2px 6px; font-size: 0.65rem; border-color: rgba(139,92,246,0.3); align-self: flex-end;" onclick="selectIdeaToAttach('${idea.id}')">📎 Прикрепить</button>
        `;
        list.appendChild(item);
    });
}

// Прикрепление идеи через поиск
let selectedAttachIdeaId = null;

function attachIdeaToChatModal() {
    try { SoundSynth.playClick(); } catch(e) {}
    const modal = document.getElementById('attach-idea-modal');
    if (modal) {
        modal.classList.add('active');
        document.getElementById('attach-idea-search').value = "";
        renderAttachIdeaList();
    }
}

function closeAttachIdeaModal() {
    const modal = document.getElementById('attach-idea-modal');
    if (modal) modal.classList.remove('active');
}

function renderAttachIdeaList() {
    const container = document.getElementById('attach-idea-list');
    if (!container) return;
    container.innerHTML = "";
    
    const searchVal = document.getElementById('attach-idea-search').value.toLowerCase();
    const filtered = ideas.filter(idea => idea.text.toLowerCase().includes(searchVal));
    
    if (filtered.length === 0) {
        container.innerHTML = `<div style="font-size:0.75rem; color:var(--text-muted); text-align:center; padding:1rem;">Мысли не найдены.</div>`;
        return;
    }
    
    filtered.forEach(idea => {
        const row = document.createElement('div');
        row.style.padding = "0.5rem";
        row.style.background = "rgba(255,255,255,0.02)";
        row.style.border = "1px solid rgba(255,255,255,0.05)";
        row.style.borderRadius = "6px";
        row.style.cursor = "pointer";
        row.style.fontSize = "0.75rem";
        row.style.transition = "background 0.2s";
        
        row.innerHTML = `
            <div style="font-weight: 700; color: var(--accent-purple);">${idea.category}</div>
            <div style="color: var(--text-main); margin-top: 0.15rem; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${escapeHTML(idea.text)}</div>
        `;
        row.onclick = () => selectIdeaToAttach(idea.id);
        row.onmouseover = () => { row.style.background = "rgba(255,255,255,0.06)"; };
        row.onmouseout = () => { row.style.background = "rgba(255,255,255,0.02)"; };
        container.appendChild(row);
    });
}

function selectIdeaToAttach(ideaId) {
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) return;
    
    const now = new Date();
    const timestamp = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    
    const userMsg = {
        sender: "@вы",
        text: `📎 Прикрепил идею: ${idea.text.substring(0, 30)}...`,
        attachedIdea: { id: idea.id, category: idea.category, text: idea.text },
        timestamp: timestamp
    };
    
    chat.messages.push(userMsg);
    
    closeAttachIdeaModal();
    renderChatMessages();
    renderChatList();
    saveToLocalStorage();
    saveToFilesystem();
    
    try { SoundSynth.playChime(); } catch(e) {}
    
    simulateChatResponse(chat.id, `[Прикрепленная идея]`, idea);
    updateChatRecommendations();
}

function viewAttachedIdea(ideaId) {
    // Переходим во вкладку архив
    switchTab('archive', document.querySelector('[onclick*="archive"]'));
    // Фильтруем все категории
    currentFilterCategory = "Все";
    const allBtn = document.querySelector('.filter-group .filter-btn');
    if (allBtn) {
        document.querySelectorAll('.filter-group .filter-btn').forEach(b => b.classList.remove('active'));
        allBtn.classList.add('active');
    }
    document.getElementById('search-input').value = "";
    renderIdeas();
    
    // Подсвечиваем карточку
    setTimeout(() => {
        // Мы ищем карточку по тексту/содержимому или скроллим
        showToast("🔍 Открыта прикрепленная мысль!");
    }, 150);
}

// ГОЛОСОВЫЕ СООБЩЕНИЯ В ЧАТЕ

async function toggleChatVoiceMessage() {
    try { SoundSynth.playClick(); } catch(e) {}
    
    const overlay = document.getElementById('chat-recording-overlay');
    const timer = document.getElementById('chat-recording-timer');
    const canvas = document.getElementById('chat-recording-canvas');
    
    if (AudioRecorder.isRecording) {
        AudioRecorder.stop();
    } else {
        overlay.style.display = 'flex';
        startBackgroundSpeechRec(); // Запуск фонового распознавания речи
        await AudioRecorder.start(
            // onStop
            (base64Data) => {
                overlay.style.display = 'none';
                const transcription = stopBackgroundSpeechRec(); // Сбор текста расшифровки
                sendVoiceMessage(base64Data, transcription);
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

function cancelChatVoiceMessage() {
    try { SoundSynth.playClick(); } catch(e) {}
    AudioRecorder.cleanup();
    document.getElementById('chat-recording-overlay').style.display = 'none';
}

function stopAndSendChatVoiceMessage() {
    try { SoundSynth.playClick(); } catch(e) {}
    AudioRecorder.stop();
}

function sendVoiceMessage(base64Data, transcription = "") {
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) return;
    
    const now = new Date();
    const timestamp = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    
    const userMsg = {
        sender: "@вы",
        text: "🎤 Голосовое сообщение",
        audioData: base64Data,
        timestamp: timestamp
    };
    if (transcription) {
        userMsg.transcription = transcription;
    }
    
    chat.messages.push(userMsg);
    
    renderChatMessages();
    renderChatList();
    saveToLocalStorage();
    saveToFilesystem();
    
    try { SoundSynth.playClick(); } catch(e) {}
    
    simulateChatResponse(chat.id, "[Голосовое сообщение]");
    updateChatRecommendations();
}


// --- КОММЕНТАРИИ ДЛЯ КАРТОЧЕК ---

function toggleComments(id) {
    const section = document.getElementById(`comments-${id}`);
    if (!section) return;
    
    try { SoundSynth.playClick(); } catch(e) {}
    
    if (section.style.display === 'none') {
        section.style.display = 'block';
        renderCommentsList(id);
    } else {
        section.style.display = 'none';
    }
}

function renderCommentsList(id) {
    const item = feedProjects.find(p => p.id === id);
    if (!item) return;
    
    if (!item.comments) {
        item.comments = [
            { author: "@misha_dev", text: "Отличный стек! Я бы добавил сюда TailwindCSS.", timestamp: "2 часа назад" },
            { author: "@lisa_design", text: "Анимации выглядят потрясающе. Какой фреймворк использовался?", timestamp: "1 час назад" }
        ];
    }
    
    const listContainer = document.querySelector(`#comments-${id} .comments-list`);
    if (!listContainer) return;
    
    listContainer.innerHTML = "";
    item.comments.forEach(c => {
        const commentDiv = document.createElement('div');
        commentDiv.style.background = "rgba(255,255,255,0.02)";
        commentDiv.style.padding = "0.4rem 0.6rem";
        commentDiv.style.borderRadius = "8px";
        commentDiv.style.fontSize = "0.8rem";
        commentDiv.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.15rem;">
                <span style="color: var(--accent-purple); font-weight: 600;">${c.author}</span>
                <span style="font-size: 0.65rem; color: var(--text-muted);">${c.timestamp}</span>
            </div>
            <div style="color: var(--text-main);">${escapeHTML(c.text)}</div>
        `;
        listContainer.appendChild(commentDiv);
    });
}

function addComment(id) {
    const item = feedProjects.find(p => p.id === id);
    if (!item) return;
    
    const input = document.getElementById(`comment-input-${id}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    
    if (!item.comments) item.comments = [];
    
    const now = new Date();
    const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    
    item.comments.push({
        author: profile.nickname || "@username",
        text: text,
        timestamp: timeStr
    });
    
    input.value = "";
    
    renderCommentsList(id);
    
    const commentsBtn = document.getElementById(`btn-comments-count-${id}`);
    if (commentsBtn) {
        commentsBtn.innerText = `💬 Комментарии (${item.comments.length})`;
    }
    
    try { SoundSynth.playClick(); } catch(e) {}
    showToast("📝 Комментарий опубликован!");
}

function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/[&<>'"]/g,
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// Безопасная подстановка строки в inline-обработчик onclick="fn('VALUE')":
// сначала экранируем как JS-строку (бэкслеш, кавычка, перевод строки),
// затем как значение HTML-атрибута (& " < >). Защищает от поломки кавычками/переносами.
function escAttr(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '')
        .replace(/\n/g, '\\n')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// --- ГОЛОСОВЫЕ ФУНКЦИИ (ДИКТОВКА, ТРАНСКРИПЦИЯ, TTS) ---

let chatSpeechRecognition = null;
let isChatDictating = false;

function toggleChatDictation(e) {
    if (e) e.stopPropagation();
    try { SoundSynth.playClick(); } catch(err) {}

    const btn = document.getElementById('chat-dict-btn');
    const input = document.getElementById('chat-message-input');

    if (!btn || !input) return;

    if (isChatDictating) {
        if (chatSpeechRecognition) chatSpeechRecognition.stop();
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert("Распознавание речи не поддерживается вашим браузером. Попробуйте Chrome, Edge или Safari.");
        return;
    }

    chatSpeechRecognition = new SpeechRecognition();
    chatSpeechRecognition.continuous = true;
    chatSpeechRecognition.interimResults = true;
    
    let currentLang = localStorage.getItem('life_folder_lang') || 'en';
    if (currentLang === 'uk') currentLang = 'uk-UA';
    else if (currentLang === 'ru') currentLang = 'ru-RU';
    else currentLang = 'en-US';
    
    chatSpeechRecognition.lang = currentLang;

    chatSpeechRecognition.onstart = () => {
        isChatDictating = true;
        btn.classList.add('recording');
        input.dataset.baseText = input.value;
    };

    chatSpeechRecognition.onend = () => {
        isChatDictating = false;
        btn.classList.remove('recording');
        delete input.dataset.baseText;
    };

    chatSpeechRecognition.onerror = (err) => {
        console.error("Chat speech recognition error:", err);
        isChatDictating = false;
        btn.classList.remove('recording');
    };

    chatSpeechRecognition.onresult = (event) => {
        let finalTrans = "";
        let interimTrans = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTrans += event.results[i][0].transcript;
            } else {
                interimTrans += event.results[i][0].transcript;
            }
        }
        
        const base = input.dataset.baseText || "";
        if (finalTrans) {
            const newBase = (base.trim() + " " + finalTrans).trim();
            input.dataset.baseText = newBase;
            input.value = newBase;
        } else {
            input.value = (base.trim() + " " + interimTrans).trim();
        }
    };

    chatSpeechRecognition.start();
}

let backgroundSpeechRec = null;
let backgroundTranscriptionText = "";

function startBackgroundSpeechRec() {
    backgroundTranscriptionText = "";
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    backgroundSpeechRec = new SpeechRecognition();
    backgroundSpeechRec.continuous = true;
    backgroundSpeechRec.interimResults = false;
    
    let currentLang = localStorage.getItem('life_folder_lang') || 'en';
    if (currentLang === 'uk') currentLang = 'uk-UA';
    else if (currentLang === 'ru') currentLang = 'ru-RU';
    else currentLang = 'en-US';
    
    backgroundSpeechRec.lang = currentLang;

    backgroundSpeechRec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; ++i) {
            if (e.results[i].isFinal) {
                backgroundTranscriptionText += e.results[i][0].transcript + " ";
            }
        }
    };

    backgroundSpeechRec.onerror = (err) => {
        console.warn("Background speech recognition error:", err);
    };

    try {
        backgroundSpeechRec.start();
    } catch(e) {
        console.warn("Failed to start background speech recognition:", e);
    }
}

function stopBackgroundSpeechRec() {
    if (backgroundSpeechRec) {
        try {
            backgroundSpeechRec.stop();
        } catch(e) {}
    }
    return backgroundTranscriptionText.trim();
}

function toggleTranscription(btn) {
    try { SoundSynth.playClick(); } catch(e) {}
    const container = btn.nextElementSibling;
    if (!container) return;
    if (container.style.display === 'none') {
        container.style.display = 'block';
        btn.innerText = '[A] Скрыть';
    } else {
        container.style.display = 'none';
        btn.innerText = '[A] Текст';
    }
}

function playTtsMessage(btn, text) {
    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        btn.innerText = "▶️ Слушать";
        return;
    }
    
    btn.innerText = "⏹️ Стоп";
    try { SoundSynth.playClick(); } catch(e) {}
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    let currentLang = localStorage.getItem('life_folder_lang') || 'en';
    if (currentLang === 'uk') utterance.lang = 'uk-UA';
    else if (currentLang === 'ru') utterance.lang = 'ru-RU';
    else currentLang = 'en-US';
    
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(v => v.lang.startsWith(utterance.lang) || v.lang.startsWith(localStorage.getItem('life_folder_lang')));
    if (matchingVoice) utterance.voice = matchingVoice;
    
    utterance.onend = () => {
        btn.innerText = "▶️ Слушать";
    };
    
    utterance.onerror = () => {
        btn.innerText = "▶️ Слушать";
    };
    
    window.speechSynthesis.speak(utterance);
}

async function shareContent(title, text) {
    if (navigator.share) {
        try {
            await navigator.share({
                title: title,
                text: text
            });
            showToast("📤 Успешно отправлено!");
        } catch (err) {
            console.log("Шеринг отменен или произошла ошибка:", err);
        }
    } else {
        try {
            await navigator.clipboard.writeText(text);
            showToast("📋 Текст скопирован в буфер обмена!");
        } catch (err) {
            console.error("Не удалось скопировать текст:", err);
            alert("Не поддерживается шеринг. Скопировано вручную:\n\n" + text);
        }
    }
}

function shareColliderResult() {
    const title = document.getElementById('result-title').innerText;
    const desc = document.getElementById('result-desc').innerText;
    const text = `LiveFolder Collider Concept:\n\n${title}\n\n${desc}`;
    shareContent(title, text);
}

function shareBrainAnswer() {
    const panel = document.getElementById('brain-answer-panel');
    if (!panel) return;
    let text = panel.innerText || "";
    // Clean up text
    text = text.replace("📤 Поделиться", "").trim();
    shareContent("Ответ ИИ-Мозга LiveFolder", text);
}

// === СИНХРОНИЗАЦИЯ МОЗГА И РЕЙТИНГИ (ЛАЙКИ/ДИЗЛАЙКИ, АНТИ-СПАМ) ===

function updateSyncPanelStats() {
    const localCountEl = document.getElementById('sync-local-count');
    const globalCountEl = document.getElementById('sync-global-count');
    const reputationCountEl = document.getElementById('sync-reputation-count');
    
    if (localCountEl) {
        localCountEl.innerText = (typeof ideas !== 'undefined') ? ideas.length : 0;
    }
    
    const creatorNick = profile.nickname || "@вы";
    const myPublished = feedProjects.filter(p => p.creator === creatorNick || p.creator === "@вы");
    
    if (globalCountEl) {
        globalCountEl.innerText = myPublished.length;
    }
    
    const totalRep = myPublished.reduce((sum, p) => sum + (p.likes || 0), 0);
    if (reputationCountEl) {
        reputationCountEl.innerText = totalRep + " ❤️";
    }
}

function publishEntireBrain() {
    if (typeof ideas === 'undefined' || ideas.length === 0) {
        showToast("⚠️ У вас нет сохраненных мыслей в архиве!");
        return;
    }
    
    const creatorNick = profile.nickname || "@вы";
    
    // Считаем сколько мыслей еще не опубликовано
    const unpublished = ideas.filter(idea => {
        return !feedProjects.some(p => p.originalId === idea.id || (p.text === idea.text && p.creator === creatorNick));
    });
    
    if (unpublished.length === 0) {
        showToast("💡 Все ваши мысли уже синхронизированы с Мастерской!");
        return;
    }
    
    const btn = document.getElementById('btn-sync-brain');
    const progressContainer = document.getElementById('sync-progress-container');
    const progressBar = document.getElementById('sync-progress-bar');
    const progressStatus = document.getElementById('sync-progress-status');
    const progressPercent = document.getElementById('sync-progress-percent');
    
    if (btn) btn.disabled = true;
    if (progressContainer) progressContainer.style.display = 'block';
    
    try { SoundSynth.playCharge(); } catch(e) {}
    
    let currentPercent = 0;
    const interval = setInterval(() => {
        currentPercent += 5;
        if (progressBar) progressBar.style.width = currentPercent + "%";
        if (progressPercent) progressPercent.innerText = currentPercent + "%";
        
        if (currentPercent === 20 && progressStatus) progressStatus.innerText = "Подключение к узлам глобального архива...";
        if (currentPercent === 50 && progressStatus) progressStatus.innerText = "Сжатие и шифрование нейросвязей...";
        if (currentPercent === 80 && progressStatus) progressStatus.innerText = "Загрузка и индексация базы (" + unpublished.length + " мыслей)...";
        
        if (currentPercent >= 100) {
            clearInterval(interval);
            
            // Выполняем саму публикацию
            const mapLocations = [
                { location: "Москва", x: 580, y: 130 },
                { location: "Силиконовая Долина", x: 140, y: 180 },
                { location: "Лондон", x: 460, y: 130 },
                { location: "Сидней", x: 860, y: 400 },
                { location: "Сеул", x: 800, y: 190 }
            ];
            
            unpublished.forEach((idea, index) => {
                const rLoc = mapLocations[(index + Math.floor(Math.random() * mapLocations.length)) % mapLocations.length];
                const feedItem = {
                    id: "feed-" + Date.now() + "-" + index,
                    originalId: idea.id,
                    text: idea.text,
                    category: idea.category || "Проекты",
                    creator: creatorNick,
                    likes: 0,
                    location: rLoc.location,
                    x: rLoc.x,
                    y: rLoc.y,
                    collaborations: [
                        { id: "c-gen-" + Date.now() + "-" + index, role: "Соавтор / Партнер", desc: "Развитие и доработка концепции совместно" }
                    ],
                    orders: [
                        { id: "o-gen-" + Date.now() + "-" + index, task: "Реализовать в Sandbox", budget: 100 + (Math.floor(Math.random() * 4) * 50), status: "open" }
                    ],
                    teamSpecs: idea.teamSpecs ? JSON.parse(JSON.stringify(idea.teamSpecs)) : {}
                };
                feedProjects.unshift(feedItem);
            });
            
            try { SoundSynth.playChime(); } catch(e) {}
            showToast(`🎉 Успешно выгружено ${unpublished.length} мыслей в Мастерскую Мира!`);
            
            if (btn) btn.disabled = false;
            if (progressContainer) progressContainer.style.display = 'none';
            if (progressBar) progressBar.style.width = "0%";
            
            // Запускаем оффлайн симуляцию активности
            startSimulatedActivityOnPublishedIdeas(unpublished.map(i => i.text));
            
            renderFeed();
            updateSyncPanelStats();
        }
    }, 100);
}

function dislikeFeedIdea(id) {
    let likedIds = [];
    try {
        likedIds = JSON.parse(localStorage.getItem('life_folder_liked_ids') || '[]');
    } catch(e) {
        likedIds = [];
    }
    
    if (likedIds.includes(id)) {
        showToast("⚠️ Вы уже оценили этот проект!");
        return;
    }
    
    const item = feedProjects.find(p => p.id === id);
    if (item) {
        item.likes = (item.likes || 0) - 1;
        likedIds.push(id);
        localStorage.setItem('life_folder_liked_ids', JSON.stringify(likedIds));
        
        try { SoundSynth.playClick(); } catch(e) {}
        renderFeed();
        
        showToast("👎 Жалоба/дизлайк зарегистрирован!");
    }
}

function changeFeedSorting(mode) {
    feedSortMode = mode;
    try { SoundSynth.playClick(); } catch(e) {}
    
    const btnLikes = document.getElementById('btn-sort-likes');
    const btnNewest = document.getElementById('btn-sort-newest');
    
    if (btnLikes && btnNewest) {
        if (mode === 'likes') {
            btnLikes.classList.add('active');
            btnLikes.style.background = 'rgba(255, 255, 255, 0.08)';
            btnLikes.style.color = '#fff';
            btnNewest.classList.remove('active');
            btnNewest.style.background = 'transparent';
            btnNewest.style.color = 'var(--text-muted)';
        } else {
            btnNewest.classList.add('active');
            btnNewest.style.background = 'rgba(255, 255, 255, 0.08)';
            btnNewest.style.color = '#fff';
            btnLikes.classList.remove('active');
            btnLikes.style.background = 'transparent';
            btnLikes.style.color = 'var(--text-muted)';
        }
    }
    
    renderFeed();
}

function changeSpamFilter(value) {
    feedSpamFilterMode = value;
    try { SoundSynth.playClick(); } catch(e) {}
    renderFeed();
}

function toggleSpamList() {
    showSpamList = !showSpamList;
    try { SoundSynth.playClick(); } catch(e) {}
    
    const container = document.getElementById('feed-spam-container');
    const chevron = document.getElementById('feed-spam-chevron');
    
    if (container && chevron) {
        if (showSpamList) {
            container.style.display = 'grid';
            chevron.innerText = '▲';
            renderFeed(); // перерендерим, чтобы наполнить спам-список
        } else {
            container.style.display = 'none';
            chevron.innerText = '▼';
        }
    }
}

function startSimulatedActivityOnPublishedIdeas(ideaTexts) {
    // Через 8 секунд начнется активность
    setTimeout(() => {
        simulateRandomFeedActivity(ideaTexts);
    }, 8000);
}

function simulateRandomFeedActivity(ideaTexts) {
    const creatorNick = profile.nickname || "@вы";
    
    // Ищем наши проекты в feedProjects
    const myProjects = feedProjects.filter(p => p.creator === creatorNick || p.creator === "@вы");
    if (myProjects.length === 0) return;
    
    // Выбираем случайный проект из наших
    const randomProject = myProjects[Math.floor(Math.random() * myProjects.length)];
    
    const botUsers = [
        { nick: "@artem_iot", name: "Артем" },
        { nick: "@sveta_games", name: "Света" },
        { nick: "@karl_cyber", name: "Карл" },
        { nick: "@johndoe", name: "John" },
        { nick: "@mary_web3", name: "Мария" },
        { nick: "@alex_ai", name: "Алексей" }
    ];
    const rBot = botUsers[Math.floor(Math.random() * botUsers.length)];
    
    // Определяем качество мысли
    const text = randomProject.text || "";
    const isShort = text.length < 20;
    const isGibberish = /^[а-яА-Яa-zA-Z\s]{0,2}$|^[0-9]+$|^[ыыыаааеееёёё]+$/i.test(text.trim()) || text.toLowerCase().includes("тест") || text.toLowerCase().includes("test");
    
    // Если спам/плохое качество
    if (isShort || isGibberish) {
        // Дизлайк!
        randomProject.likes = (randomProject.likes || 0) - 1;
        try { SoundSynth.playClick(); } catch(e) {}
        showToast(`⚠️ Пользователь ${rBot.nick} оставил жалобу/дизлайк 👎 на ваш пост (низкое качество)`);
        
        // Добавляем комментарий с критикой
        const spamComments = [
            "Что это за мусор? Пожалуйста, пишите развернутые мысли.",
            "Это спам какой-то. Модерация, ау!",
            "Ничего не понятно, слишком коротко.",
            "Кажется, этот мозг не заполнен полезным...",
            "Дизлайк за бессмысленное наполнение."
        ];
        if (!randomProject.comments) randomProject.comments = [];
        randomProject.comments.push({
            author: rBot.nick,
            text: spamComments[Math.floor(Math.random() * spamComments.length)],
            timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
        });
        
    } else {
        // Лайк!
        randomProject.likes = (randomProject.likes || 0) + 1;
        try { SoundSynth.playChime(); } catch(e) {}
        showToast(`🔥 Ваш проект получил лайк ❤️ от ${rBot.nick}!`);
        
        // Комментарий с одобрением
        const goodComments = [
            "Вау, отличный концепт! Буду следить за ходом работы.",
            "Интересная идея, а как планируете решать техническую часть?",
            "О, я как раз искал соавтора под похожий стек!",
            "Лайк за оригинальность. Успехов в реализации!",
            "Это действительно полезная штука. Попробую форкнуть.",
            "Круто! А Sandbox IDE потянет сборку прототипа?"
        ];
        if (!randomProject.comments) randomProject.comments = [];
        randomProject.comments.push({
            author: rBot.nick,
            text: goodComments[Math.floor(Math.random() * goodComments.length)],
            timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
        });
    }
    
    // Перерендер
    if (currentFeedView === 'list') {
        renderFeed();
    }
    updateSyncPanelStats();
    
    // Планируем следующую активность (через 12-25 секунд)
    setTimeout(() => {
        simulateRandomFeedActivity(ideaTexts);
    }, 12000 + Math.random() * 13000);
}