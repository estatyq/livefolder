// Логика Мастерской Мира (Глобальный Фид, Карта и Коллаборации)
// ==========================================

let currentFeedView = 'list';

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

function changeFeedView(view, btn) {
    try { SoundSynth.playClick(); } catch(e) {}
    currentFeedView = view;

    // Смена активных стилей кнопок меню
    const listBtn = document.getElementById('btn-feed-list');
    const mapBtn = document.getElementById('btn-feed-map');
    const collabBtn = document.getElementById('btn-feed-collab');

    if (listBtn && mapBtn && collabBtn) {
        [listBtn, mapBtn, collabBtn].forEach(b => {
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

    if (listView) listView.style.display = view === 'list' ? 'block' : 'none';
    if (mapView) mapView.style.display = view === 'map' ? 'block' : 'none';
    if (collabView) collabView.style.display = view === 'collab' ? 'block' : 'none';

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
    }
}

function renderFeed() {
    const container = document.getElementById('feed-container');
    if (!container) return;
    container.innerHTML = "";

    if (feedProjects.length === 0) {
        container.innerHTML = `<div class="collider-placeholder" style="grid-column: 1/-1;">Мастерская пока пуста. Будьте первыми, кто опубликует идею!</div>`;
        return;
    }

    feedProjects.forEach(item => {
        const card = document.createElement('div');
        card.className = "thought-card";
        card.style.borderColor = "rgba(139, 92, 246, 0.2)";
        card.style.background = "rgba(17, 24, 39, 0.45)";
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
                <div class="card-actions" style="display: flex; gap: 0.4rem; align-items: center;">
                    <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #f43f5e; border-color: rgba(244, 63, 94, 0.3); background: rgba(244, 63, 94, 0.05); cursor: pointer;" onclick="likeFeedIdea('${item.id}')">❤️ ${item.likes || 0}</button>
                    <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #3b82f6; border-color: rgba(59, 130, 246, 0.3); background: rgba(59, 130, 246, 0.05); cursor: pointer;" onclick="forkIdea('${item.id}')">📥 Fork</button>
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
        `;
        container.appendChild(card);
    });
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
                    <div class="collab-footer">
                        <span style="font-size: 0.75rem; color: var(--text-muted);">Условия: Доля в стартапе</span>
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
                    <div class="collab-footer">
                        <div class="budget-badge">💰 $${order.budget} USD</div>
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
    const item = feedProjects.find(p => p.id === id);
    if (item) {
        item.likes = (item.likes || 0) + 1;
        try { SoundSynth.playClick(); } catch(e) {}
        if (currentFeedView === 'list') renderFeed();
        else if (currentFeedView === 'map') {
            const popup = document.getElementById('map-card-popup');
            if (popup && popup.style.display === 'block') {
                const likeBtn = document.getElementById('map-popup-like');
                if (likeBtn) likeBtn.innerText = `❤️ ${item.likes || 0}`;
            }
        }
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

function pushIdea(id) {
    const idea = ideas.find(i => i.id === id);
    if (!idea) return;

    const exists = feedProjects.some(p => p.originalId === id || (p.text === idea.text && p.creator === "@вы"));
    if (exists) {
        showToast("💡 Эта мысль уже опубликована в Мастерской Мира!");
        return;
    }

    try { SoundSynth.playCharge(); } catch(e) {}
    showToast("⚡ Подготовка пакета идеи к публикации...");
    
    setTimeout(() => {
        const mapLocations = [
            { location: "Москва", x: 580, y: 130 },
            { location: "Силиконовая Долина", x: 140, y: 180 },
            { location: "Лондон", x: 460, y: 130 },
            { location: "Сидней", x: 860, y: 400 },
            { location: "Сеул", x: 800, y: 190 }
        ];
        const rLoc = mapLocations[Math.floor(Math.random() * mapLocations.length)];
        
        const newFeedItem = {
            id: "feed-" + Date.now(),
            originalId: id,
            text: idea.text,
            category: idea.category || "Проекты",
            creator: "@вы",
            likes: 0,
            location: rLoc.location,
            x: rLoc.x,
            y: rLoc.y,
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
        showToast("🚀 Успешно опубликовано в Мастерскую Мира!");
        
        if (currentFeedView === 'list') renderFeed();
        else if (currentFeedView === 'map') renderWorldMap();
        else if (currentFeedView === 'collab') renderCollaborations();
    }, 1200);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}