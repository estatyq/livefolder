// Логика Мастерской Мира (Глобальный Фид, Карта и Коллаборации)
// ==========================================

let currentFeedView = 'list';
let feedSortMode = 'likes'; // 'likes' or 'newest'
let feedSpamFilterMode = 'safe'; // 'safe', 'strict', or 'all'
let showSpamList = false; // toggling display of spam cards

// Таблица городов мира (реальные lat/lng) — для детерминированного гео-разброса
// проектов по карте. nx/ny считаются эквидистантной проекцией (см. mapLonLatToNorm).
const MAP_CITIES = [
    { name: "Нью-Йорк",        lat: 40.71,  lng: -74.01 },
    { name: "Сан-Франциско",   lat: 37.77,  lng: -122.42 },
    { name: "Лос-Анджелес",    lat: 34.05,  lng: -118.24 },
    { name: "Чикаго",          lat: 41.88,  lng: -87.63 },
    { name: "Торонто",         lat: 43.65,  lng: -79.38 },
    { name: "Мехико",          lat: 19.43,  lng: -99.13 },
    { name: "Богота",          lat: 4.71,   lng: -74.07 },
    { name: "Лима",            lat: -12.05, lng: -77.04 },
    { name: "Сан-Паулу",       lat: -23.55, lng: -46.63 },
    { name: "Буэнос-Айрес",    lat: -34.60, lng: -58.38 },
    { name: "Лондон",          lat: 51.51,  lng: -0.13 },
    { name: "Париж",           lat: 48.86,  lng: 2.35 },
    { name: "Берлин",          lat: 52.52,  lng: 13.40 },
    { name: "Амстердам",       lat: 52.37,  lng: 4.90 },
    { name: "Мадрид",          lat: 40.42,  lng: -3.70 },
    { name: "Рим",             lat: 41.90,  lng: 12.50 },
    { name: "Стокгольм",       lat: 59.33,  lng: 18.07 },
    { name: "Варшава",         lat: 52.23,  lng: 21.01 },
    { name: "Стамбул",         lat: 41.01,  lng: 28.98 },
    { name: "Москва",          lat: 55.75,  lng: 37.62 },
    { name: "Санкт-Петербург", lat: 59.94,  lng: 30.31 },
    { name: "Каир",            lat: 30.04,  lng: 31.24 },
    { name: "Лагос",           lat: 6.52,   lng: 3.38 },
    { name: "Найроби",         lat: -1.29,  lng: 36.82 },
    { name: "Йоханнесбург",    lat: -26.20, lng: 28.05 },
    { name: "Дубай",           lat: 25.20,  lng: 55.27 },
    { name: "Тель-Авив",       lat: 32.07,  lng: 34.78 },
    { name: "Мумбаи",          lat: 19.08,  lng: 72.88 },
    { name: "Бангалор",        lat: 12.97,  lng: 77.59 },
    { name: "Сингапур",        lat: 1.35,   lng: 103.82 },
    { name: "Бангкок",         lat: 13.76,  lng: 100.50 },
    { name: "Пекин",           lat: 39.90,  lng: 116.41 },
    { name: "Шанхай",          lat: 31.23,  lng: 121.47 },
    { name: "Гонконг",         lat: 22.32,  lng: 114.17 },
    { name: "Сеул",            lat: 37.55,  lng: 126.98 },
    { name: "Токио",           lat: 35.68,  lng: 139.69 },
    { name: "Сидней",          lat: -33.87, lng: 151.21 },
    { name: "Окленд",          lat: -36.85, lng: 174.76 }
];

// Эквидистантная (цилиндрическая) проекция lat/lng -> нормализованные 0..1 координаты карты
function mapLonLatToNorm(lng, lat) {
    return { nx: (lng + 180) / 360, ny: (90 - lat) / 180 };
}

// Детерминированный строковый хэш (FNV-подобный) — стабильное место проекта между перезагрузками
function mapHash(str) {
    let h = 2166136261;
    str = String(str || "anon");
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
}

// Обогащаем feedProjects гео-координатами (детерминированно) + демо-вакансиями/заказами
function enrichFeedProjects() {
    if (typeof feedProjects === 'undefined') return;

    feedProjects.forEach((proj, idx) => {
        const seed = mapHash(proj.id || proj.creator || ('proj' + idx));
        const city = MAP_CITIES[seed % MAP_CITIES.length];
        const base = mapLonLatToNorm(city.lng, city.lat);
        // Стабильный микро-разброс вокруг города (чтобы проекты одного города не слипались)
        const jx = (((seed >>> 8) & 0xff) / 255 - 0.5) * 0.018;
        const jy = (((seed >>> 16) & 0xff) / 255 - 0.5) * 0.018;

        proj.location = proj.location || city.name;
        proj._nx = base.nx + jx;
        proj._ny = base.ny + jy;

        proj.collaborations = proj.collaborations || [{ id: "c_gen_" + idx, role: "Дизайнер", desc: "Создание брендбука проекта" }];
        proj.orders = proj.orders || [{ id: "o_gen_" + idx, task: "Оптимизация рендеринга графики", budget: 120, status: "open" }];
    });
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

    // Останавливаем цикл карты при уходе с неё (на карте он перезапустится ниже)
    if (view !== 'map' && typeof stopProjectMap === 'function') stopProjectMap();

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

// ===================== ULTRA «Карта Проектов» (canvas-движок) =====================
// Живая интерактивная карта мира: гео-разброс проектов, неоновые маркеры, бегущие
// импульсы по связям, parallax-звёзды, pan/zoom, HUD с легендой. По духу — как Сад идей.

let projectMapCanvas = null, projectMapCtx = null;
let mapAnimationId = null;
let mapInitDone = false;
let mapNodes = [];                 // { item, nx, ny, sx, sy, r, color, phase }
let mapStars = [];                 // фоновое звёздное небо (parallax)
let mapDots = [];                  // точки-силуэты континентов (нормализованные, считаются 1 раз)
let mapPulses = [];                // бегущие огоньки по связям
let mapView = { scale: 1, offsetX: 0, offsetY: 0 };
let mapHoverNode = null;
let mapSelectedId = null;
let mapActiveCategory = null;      // активный фильтр легенды (null = все)
let mapDpr = 1;
let mapTick = 0;

// Упрощённые контуры континентов в координатах [lng, lat] — для силуэта-точек и заливки
const MAP_CONTINENTS = [
    [[-168,66],[-150,71],[-95,71],[-82,52],[-64,48],[-78,26],[-97,18],[-106,23],[-124,40],[-140,58],[-165,60]], // С. Америка
    [[-55,60],[-22,70],[-18,76],[-45,80],[-58,68]],                                                              // Гренландия
    [[-81,9],[-60,6],[-48,-2],[-35,-7],[-40,-23],[-58,-35],[-72,-53],[-76,-30],[-81,-12]],                       // Ю. Америка
    [[-10,36],[-2,43],[2,51],[12,54],[24,55],[30,46],[20,40],[8,37]],                                            // Европа
    [[-17,28],[2,33],[12,33],[33,31],[44,12],[51,4],[41,-3],[37,-26],[20,-35],[12,-18],[-5,5],[-16,16]],         // Африка
    [[26,42],[40,48],[60,62],[100,73],[145,72],[170,67],[160,55],[140,48],[125,38],[122,30],[108,18],[95,8],[78,8],[72,22],[58,38],[44,40],[33,38]], // Азия
    [[114,-22],[131,-12],[142,-11],[151,-25],[146,-38],[129,-32],[115,-34]],                                     // Австралия
    [[-9,50],[2,52],[2,59],[-6,58]]                                                                              // Британия (мелочь для узнаваемости)
];

function mapHexToRgba(hex, a) {
    const h = (hex || "#10b981").replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Точка внутри полигона (ray casting), полигон в [lng,lat]
function mapPointInPoly(lng, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
}

// Один раз: сетка точек-силуэта суши (нормализованные координаты)
function buildMapDots() {
    mapDots = [];
    for (let lat = 80; lat >= -56; lat -= 3.2) {
        for (let lng = -178; lng <= 178; lng += 3.2) {
            for (let c = 0; c < MAP_CONTINENTS.length; c++) {
                if (mapPointInPoly(lng, lat, MAP_CONTINENTS[c])) {
                    const p = mapLonLatToNorm(lng, lat);
                    mapDots.push({ nx: p.nx, ny: p.ny });
                    break;
                }
            }
        }
    }
}

function buildMapStars() {
    mapStars = [];
    for (let i = 0; i < 140; i++) {
        mapStars.push({
            nx: Math.random(),
            ny: Math.random(),
            z: 0.25 + Math.random() * 0.75,           // глубина -> размер + parallax
            tw: Math.random() * Math.PI * 2            // фаза мерцания
        });
    }
}

// Нормализованные 0..1 -> экранные CSS-пиксели с учётом вида (scale/offset)
function mapToScreen(nx, ny) {
    const W = projectMapCanvas.clientWidth, H = projectMapCanvas.clientHeight;
    const baseX = nx * W;
    const baseY = ny * H * 0.9 + H * 0.05;            // небольшие вертикальные поля
    const cx = W / 2, cy = H / 2;
    return {
        x: (baseX - cx) * mapView.scale + cx + mapView.offsetX,
        y: (baseY - cy) * mapView.scale + cy + mapView.offsetY
    };
}

// Пересобрать узлы из feedProjects (на init и при изменениях ленты)
function rebuildMapNodes() {
    mapNodes = [];
    if (typeof feedProjects === 'undefined') return;
    feedProjects.forEach((item, i) => {
        if (typeof item._nx !== 'number') return;     // на случай, если enrich ещё не отработал
        const color = categoryColors[item.category] || "#10b981";
        const likes = item.likes || 0;
        mapNodes.push({
            item, nx: item._nx, ny: item._ny, sx: 0, sy: 0,
            r: 4 + Math.min(8, likes / 18),
            color, phase: (mapHash(item.id || ('n' + i)) % 1000) / 1000 * Math.PI * 2
        });
    });
}

function resizeMapCanvas() {
    if (!projectMapCanvas) return;
    mapDpr = window.devicePixelRatio || 1;
    const w = projectMapCanvas.clientWidth, h = projectMapCanvas.clientHeight;
    projectMapCanvas.width = Math.max(1, Math.round(w * mapDpr));
    projectMapCanvas.height = Math.max(1, Math.round(h * mapDpr));
    projectMapCtx.setTransform(mapDpr, 0, 0, mapDpr, 0, 0);
}

function resetMapView() {
    try { SoundSynth.playClick(); } catch (e) {}
    mapView = { scale: 1, offsetX: 0, offsetY: 0 };
}

// Лёгкий доступ к переводу для строк, рендерящихся из JS (с фолбэком)
function mapT(key, fallback) {
    const lang = localStorage.getItem('life_folder_lang') || 'ru';
    return (typeof Translations !== 'undefined' && Translations[lang] && Translations[lang][key]) || fallback;
}

function renderMapLegend() {
    const box = document.getElementById('map-legend');
    if (!box) return;
    const counts = {};
    mapNodes.forEach(n => { const c = n.item.category || '—'; counts[c] = (counts[c] || 0) + 1; });
    const cats = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

    let html = `<button class="map-legend-chip${mapActiveCategory === null ? ' active' : ''}" onclick="toggleMapCategory(null)">`
             + `<span class="map-legend-dot" style="background:linear-gradient(135deg,#a78bfa,#34d399);"></span>`
             + `${escapeHTML(mapT('map_legend_all', 'Все'))} <b>${mapNodes.length}</b></button>`;
    cats.forEach(cat => {
        const color = categoryColors[cat] || "#10b981";
        const active = mapActiveCategory === cat;
        html += `<button class="map-legend-chip${active ? ' active' : ''}" onclick="toggleMapCategory('${escAttr(cat)}')">`
             + `<span class="map-legend-dot" style="background:${color};box-shadow:0 0 8px ${color};"></span>`
             + `${escapeHTML(cat)} <b>${counts[cat]}</b></button>`;
    });
    box.innerHTML = html;

    const countEl = document.getElementById('map-count');
    if (countEl) countEl.innerText = mapNodes.length;
}

function toggleMapCategory(cat) {
    try { SoundSynth.playClick(); } catch (e) {}
    mapActiveCategory = (cat === mapActiveCategory) ? null : cat;
    renderMapLegend();
}

function mapNodeActive(node) {
    return mapActiveCategory === null || node.item.category === mapActiveCategory;
}

// Точка входа (имя сохранено ради существующих вызовов в changeFeedView/like/fork)
function renderWorldMap() {
    projectMapCanvas = document.getElementById('projectMapCanvas');
    if (!projectMapCanvas) return;
    projectMapCtx = projectMapCanvas.getContext('2d');

    if (typeof enrichFeedProjects === 'function') enrichFeedProjects();
    rebuildMapNodes();
    renderMapLegend();

    if (!mapInitDone) {
        buildMapDots();
        buildMapStars();
        attachMapListeners();
        window.addEventListener('resize', () => { if (currentFeedView === 'map') resizeMapCanvas(); });
        mapInitDone = true;
    }
    resizeMapCanvas();

    if (!mapAnimationId) animateProjectMap();
}

function stopProjectMap() {
    if (mapAnimationId) { cancelAnimationFrame(mapAnimationId); mapAnimationId = null; }
}

function animateProjectMap() {
    // Крутим цикл только пока открыта именно карта Мастерской Мира
    const activeTab = document.querySelector('.tab-content.active');
    if (!projectMapCanvas || !activeTab || activeTab.id !== 'tab-feed' || currentFeedView !== 'map') {
        stopProjectMap();
        return;
    }
    mapAnimationId = requestAnimationFrame(animateProjectMap);
    mapTick++;

    const ctx = projectMapCtx;
    const W = projectMapCanvas.clientWidth, H = projectMapCanvas.clientHeight;
    ctx.clearRect(0, 0, W, H);

    // 1) Звёздное небо с parallax (смещается слабее самой карты)
    for (const s of mapStars) {
        const px = s.nx * W + mapView.offsetX * s.z * 0.4;
        const py = s.ny * H + mapView.offsetY * s.z * 0.4;
        const wx = ((px % W) + W) % W, wy = ((py % H) + H) % H;
        const tw = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(mapTick * 0.03 + s.tw));
        ctx.beginPath();
        ctx.arc(wx, wy, s.z * 1.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180, 200, 255, ${tw * s.z})`;
        ctx.fill();
    }

    // 2) Силуэт континентов (точки-сетка) + мягкая заливка
    ctx.fillStyle = "rgba(120, 150, 230, 0.10)";
    for (const d of mapDots) {
        const p = mapToScreen(d.nx, d.ny);
        if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
        ctx.fillRect(p.x, p.y, 1.6 * mapView.scale, 1.6 * mapView.scale);
    }

    // 3) Связи между близкими проектами + бегущие импульсы
    const thr = 0.16;
    for (let i = 0; i < mapNodes.length; i++) {
        const a = mapNodes[i];
        if (!mapNodeActive(a)) continue;
        for (let j = i + 1; j < mapNodes.length; j++) {
            const b = mapNodes[j];
            if (!mapNodeActive(b)) continue;
            const dx = a.nx - b.nx, dy = a.ny - b.ny;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist >= thr) continue;
            const pa = mapToScreen(a.nx, a.ny), pb = mapToScreen(b.nx, b.ny);
            const alpha = (1 - dist / thr) * 0.32;
            const grad = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
            grad.addColorStop(0, mapHexToRgba(a.color, alpha));
            grad.addColorStop(1, mapHexToRgba(b.color, alpha));
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 7]);
            ctx.lineDashOffset = -mapTick * 0.6;
            ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
            ctx.setLineDash([]);
            // изредка запускаем импульс
            if (mapPulses.length < 60 && Math.random() < 0.004) {
                mapPulses.push({ a, b, t: 0, speed: 0.012 + Math.random() * 0.02, color: a.color });
            }
        }
    }

    // импульсы
    for (let i = mapPulses.length - 1; i >= 0; i--) {
        const pl = mapPulses[i];
        pl.t += pl.speed;
        if (pl.t >= 1 || !mapNodeActive(pl.a) || !mapNodeActive(pl.b)) { mapPulses.splice(i, 1); continue; }
        const pa = mapToScreen(pl.a.nx, pl.a.ny), pb = mapToScreen(pl.b.nx, pl.b.ny);
        const x = pa.x + (pb.x - pa.x) * pl.t, y = pa.y + (pb.y - pa.y) * pl.t;
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = mapHexToRgba(pl.color, 0.9);
        ctx.shadowColor = pl.color; ctx.shadowBlur = 10;
        ctx.fill(); ctx.shadowBlur = 0;
    }

    // 4) Маркеры проектов
    for (const n of mapNodes) {
        const p = mapToScreen(n.nx, n.ny);
        n.sx = p.x; n.sy = p.y;
        const dim = !mapNodeActive(n);
        const baseA = dim ? 0.18 : 1;
        const isHover = mapHoverNode === n;
        const isSel = mapSelectedId === n.item.id;
        const r = (n.r + (isHover ? 3 : 0)) * Math.max(0.8, Math.min(1.4, mapView.scale));

        // мягкое свечение
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
        glow.addColorStop(0, mapHexToRgba(n.color, 0.45 * baseA));
        glow.addColorStop(1, mapHexToRgba(n.color, 0));
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 5, 0, Math.PI * 2); ctx.fill();

        // пульсирующее кольцо
        const pulseR = r + 4 + 8 * (0.5 + 0.5 * Math.sin(mapTick * 0.05 + n.phase));
        ctx.strokeStyle = mapHexToRgba(n.color, 0.25 * baseA);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2); ctx.stroke();

        // кольцо выбора/наведения
        if ((isSel || isHover) && !dim) {
            ctx.strokeStyle = "rgba(255,255,255,0.85)";
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2); ctx.stroke();
        }

        // ядро
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = mapHexToRgba(n.color, baseA);
        ctx.shadowColor = n.color; ctx.shadowBlur = dim ? 0 : 12;
        ctx.fill(); ctx.shadowBlur = 0;
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * baseA})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    }
}

// ---- Взаимодействие: hover / click / drag / zoom (мышь + тач) ----
let mapDrag = { active: false, moved: false, startX: 0, startY: 0, ox: 0, oy: 0 };
let mapPinch = { active: false, dist: 0, scale: 1 };

function mapEventPos(e) {
    const rect = projectMapCanvas.getBoundingClientRect();
    const src = (e.touches && e.touches[0]) ? e.touches[0] : e;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
}

function mapPickNode(x, y) {
    let best = null, bestD = 16 * 16;
    for (const n of mapNodes) {
        if (!mapNodeActive(n)) continue;
        const dx = n.sx - x, dy = n.sy - y, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = n; }
    }
    return best;
}

function mapZoomAt(factor, cx, cy) {
    const newScale = Math.max(0.5, Math.min(4, mapView.scale * factor));
    const k = newScale / mapView.scale;
    // удерживаем точку (cx,cy) на месте при зуме
    mapView.offsetX = cx - (cx - mapView.offsetX) * k;
    mapView.offsetY = cy - (cy - mapView.offsetY) * k;
    mapView.scale = newScale;
}

function positionMapPopup(node) {
    const popup = document.getElementById('map-card-popup');
    const container = document.getElementById('world-map-canvas-container');
    if (!popup || !container || !node) return;
    const cw = container.clientWidth, ch = container.clientHeight;
    const pw = 300, ph = popup.offsetHeight || 200;
    let left = node.sx + 18, top = node.sy - ph / 2;
    if (left + pw > cw - 10) left = node.sx - pw - 18;
    left = Math.max(10, Math.min(cw - pw - 10, left));
    top = Math.max(10, Math.min(ch - ph - 10, top));
    popup.style.left = left + 'px';
    popup.style.top = top + 'px';
    popup.style.right = 'auto';
    popup.style.bottom = 'auto';
}

function attachMapListeners() {
    const cv = projectMapCanvas;
    if (!cv) return;

    cv.addEventListener('mousemove', (e) => {
        const pos = mapEventPos(e);
        if (mapDrag.active) {
            mapView.offsetX = mapDrag.ox + (pos.x - mapDrag.startX);
            mapView.offsetY = mapDrag.oy + (pos.y - mapDrag.startY);
            if (Math.abs(pos.x - mapDrag.startX) + Math.abs(pos.y - mapDrag.startY) > 4) mapDrag.moved = true;
            return;
        }
        const n = mapPickNode(pos.x, pos.y);
        mapHoverNode = n;
        const label = document.getElementById('map-hover-label');
        if (n && label) {
            label.style.display = 'block';
            label.innerHTML = `📍 ${escapeHTML(n.item.location || '—')} · ${escapeHTML(n.item.creator || '@аноним')}`;
            label.style.left = Math.min(pos.x + 14, cv.clientWidth - 180) + 'px';
            label.style.top = (pos.y + 14) + 'px';
        } else if (label) {
            label.style.display = 'none';
        }
        cv.style.cursor = n ? 'pointer' : 'grab';
    });

    cv.addEventListener('mousedown', (e) => {
        const pos = mapEventPos(e);
        mapDrag = { active: true, moved: false, startX: pos.x, startY: pos.y, ox: mapView.offsetX, oy: mapView.offsetY };
        cv.style.cursor = 'grabbing';
    });

    window.addEventListener('mouseup', (e) => {
        if (!mapDrag.active) return;
        const wasMoved = mapDrag.moved;
        mapDrag.active = false;
        if (cv) cv.style.cursor = 'grab';
        if (wasMoved || !projectMapCanvas) return;
        const pos = mapEventPos(e);
        const n = mapPickNode(pos.x, pos.y);
        if (n) {
            mapSelectedId = n.item.id;
            showMapPopup(n.item.id);
            positionMapPopup(n);
        } else {
            mapSelectedId = null;
            const popup = document.getElementById('map-card-popup');
            if (popup) popup.style.display = 'none';
        }
    });

    cv.addEventListener('mouseleave', () => {
        mapHoverNode = null;
        const label = document.getElementById('map-hover-label');
        if (label) label.style.display = 'none';
    });

    cv.addEventListener('wheel', (e) => {
        e.preventDefault();
        const pos = mapEventPos(e);
        mapZoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, pos.x, pos.y);
    }, { passive: false });

    // Тач: 1 палец — pan/tap, 2 пальца — pinch-zoom
    cv.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            mapPinch = { active: true, dist: Math.hypot(dx, dy), scale: mapView.scale };
        } else if (e.touches.length === 1) {
            const pos = mapEventPos(e);
            mapDrag = { active: true, moved: false, startX: pos.x, startY: pos.y, ox: mapView.offsetX, oy: mapView.offsetY };
        }
    }, { passive: true });

    cv.addEventListener('touchmove', (e) => {
        if (mapPinch.active && e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const d = Math.hypot(dx, dy);
            const rect = cv.getBoundingClientRect();
            const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
            const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
            const target = Math.max(0.5, Math.min(4, mapPinch.scale * (d / mapPinch.dist)));
            mapZoomAt(target / mapView.scale, cx, cy);
        } else if (mapDrag.active && e.touches.length === 1) {
            const pos = mapEventPos(e);
            mapView.offsetX = mapDrag.ox + (pos.x - mapDrag.startX);
            mapView.offsetY = mapDrag.oy + (pos.y - mapDrag.startY);
            if (Math.abs(pos.x - mapDrag.startX) + Math.abs(pos.y - mapDrag.startY) > 6) mapDrag.moved = true;
        }
    }, { passive: true });

    cv.addEventListener('touchend', (e) => {
        if (mapPinch.active && e.touches.length < 2) mapPinch.active = false;
        if (mapDrag.active && e.touches.length === 0) {
            const wasMoved = mapDrag.moved;
            mapDrag.active = false;
            if (!wasMoved) {
                const n = mapPickNode(mapDrag.startX, mapDrag.startY);
                if (n) { mapSelectedId = n.item.id; showMapPopup(n.item.id); positionMapPopup(n); }
                else {
                    mapSelectedId = null;
                    const popup = document.getElementById('map-card-popup');
                    if (popup) popup.style.display = 'none';
                }
            }
        }
    }, { passive: true });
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