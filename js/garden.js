// Логика визуального Сада Идей (HTML5 Canvas)
// ==========================================
// ИНТЕРАКТИВНАЙ КИБЕР-НЕЙРОННАЯ СЕТЬ (Canvas-физика)
// ==========================================
let gardenCanvas = null;
let gardenCtx = null;
let gardenNodes = [];
let gardenLinks = [];
// Реальный граф мыслей (режим Мозга): id мысли → [{idea, weight}].
// Единый источник правды и для отрисовки синапсов, и для панели связей.
let gardenAdjacency = new Map();
let gardenPulses = [];
let gardenDraggedNode = null;
let gardenAnimationId = null;
let gardenHoveredNode = null;
let gardenSelectedNode = null;
let bgParticles = [];

// Класс фоновой частицы для созвездий (Background Particle)
class BackgroundParticle {
    constructor(width, height) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.22;
        this.vy = (Math.random() - 0.5) * 0.22;
        this.radius = 0.75 + Math.random() * 1.5;
    }
    update(width, height) {
        this.x += this.vx;
        this.y += this.vy;
        
        // Отскок от краев
        const margin = this.radius;
        if (this.x < margin || this.x > width - margin) this.vx *= -1;
        if (this.y < margin || this.y > height - margin) this.vy *= -1;

        // Плавное притяжение к курсору мыши
        if (gardenIsMouseIn) {
            const dx = gardenMouseX - this.x;
            const dy = gardenMouseY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 110 && dist > 5) {
                const force = (110 - dist) * 0.00035;
                this.vx += (dx / dist) * force;
                this.vy += (dy / dist) * force;
            }
        }
        
        // Лимит скорости частицы
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const maxSpeed = 0.6;
        if (speed > maxSpeed) {
            this.vx = (this.vx / speed) * maxSpeed;
            this.vy = (this.vy / speed) * maxSpeed;
        }
    }
    draw(ctx) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

let gardenMouseX = 0;
let gardenMouseY = 0;
let gardenIsMouseIn = false;
let gardenMode = 'float'; // 'float' или 'brain'
let gardenDragStartX = 0;
let gardenDragStartY = 0;
let gardenListenersAdded = false;
let gardenActiveHub = null;
// Гравитационные центры категорий («доли мозга») — пересчитываются под размер холста
let gardenCategoryCenters = {};

// Центр каждой категории — центроид её активных нейронов. Раньше категории
// раскладывались по фиксированному кругу и «диктовали» позиции; теперь форму графа
// задают смысловые рёбра (force-directed), а центры лишь следуют за реальными кластерами —
// от них зависят только мягкие «туманности»-ауры и слабая внутрикластерная сцепка.
function computeCategoryCenters(width, height) {
    const sums = {};
    gardenNodes.forEach(n => {
        if (n.opacity < 0.4 || !n.idea) return;
        const cat = n.idea.category;
        if (!sums[cat]) sums[cat] = { x: 0, y: 0, n: 0 };
        sums[cat].x += n.x;
        sums[cat].y += n.y;
        sums[cat].n++;
    });
    gardenCategoryCenters = {};
    for (const cat in sums) {
        gardenCategoryCenters[cat] = { x: sums[cat].x / sums[cat].n, y: sums[cat].y / sums[cat].n };
    }
}

// Мягкие радиальные «туманности» под каждым кластером — объём и подсветка долей мозга.
function drawClusterAuras() {
    if (!gardenCtx) return;
    const t = Date.now() * 0.0005;
    gardenCtx.save();
    gardenCtx.globalCompositeOperation = 'lighter';
    let idx = 0;
    for (const cat in gardenCategoryCenters) {
        const c = gardenCategoryCenters[cat];
        const color = categoryColors[cat] || "#8b5cf6";
        // Лёгкое «дыхание» радиуса, у каждого кластера своя фаза
        const pulse = 1 + Math.sin(t + idx * 1.7) * 0.08;
        const r = Math.min(gardenCanvas.width, gardenCanvas.height) * 0.22 * pulse;
        const grad = gardenCtx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
        grad.addColorStop(0, color + "22");
        grad.addColorStop(0.5, color + "10");
        grad.addColorStop(1, color + "00");
        gardenCtx.fillStyle = grad;
        gardenCtx.beginPath();
        gardenCtx.arc(c.x, c.y, r, 0, Math.PI * 2);
        gardenCtx.fill();
        idx++;
    }
    gardenCtx.restore();
}

const categoryColors = {
    "Обо мне": "#3b82f6",
    "Здоровье": "#10b981",
    "Семья": "#14b8a6",
    "Идеи": "#f43f5e",
    "Идея": "#f43f5e",
    "Проекты": "#eab308",
    "Проект": "#eab308",
    "Жизнь": "#ec4899",
    "Воспоминание": "#ec4899",
    "Шаблоны": "#8b5cf6",
    "Инсайт": "#8b5cf6",
    "Результаты": "#f97316",
    "Вопросы": "#a855f7"
};

// Класс электрического импульса (синапса) в сети
class SignalPulse {
    constructor(n1, n2, color) {
        this.n1 = n1;
        this.n2 = n2;
        this.progress = 0;
        this.speed = 0.007 + Math.random() * 0.012;
        this.color = color;
        this.radius = 2.5;
    }
    update() {
        this.progress += this.speed;
        return this.progress >= 1;
    }
    draw(ctx) {
        const x = this.n1.x + (this.n2.x - this.n1.x) * this.progress;
        const y = this.n1.y + (this.n2.y - this.n1.y) * this.progress;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(x, y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Класс нейрона (мысли) на Canvas
class IdeaNode {
    constructor(idea, canvasWidth, canvasHeight) {
        this.idea = idea;
        this.color = categoryColors[idea.category] || "#10b981";
        this.opacity = 0.0;
        this.targetOpacity = 0.0;

        // Позиционируем случайным образом ближе к центру
        this.x = canvasWidth / 2 + (Math.random() - 0.5) * (canvasWidth * 0.5);
        this.y = canvasHeight / 2 + (Math.random() - 0.5) * (canvasHeight * 0.5);
        
        this.vx = (Math.random() - 0.5) * 0.3;
        this.vy = (Math.random() - 0.5) * 0.3;
        this.baseRadius = 5.5 + Math.min(idea.text.length / 50, 4.5); // Маленькие и аккуратные ноды-нейроны
        this.radius = this.baseRadius;
        this.glowPhase = Math.random() * Math.PI * 2;
        this.hoverProgress = 0;
        
        // Световая волна (сонар/риппл) при получении импульса
        this.rippleRadius = 0;
        this.rippleOpacity = 0;
    }

    fire() {
        this.rippleRadius = this.baseRadius;
        this.rippleOpacity = 0.95;
    }

    update(width, height) {
        if (this === gardenDraggedNode) return; // Не применять силы при перетаскивании мышью

        if (gardenMode === 'brain') {
            // Лёгкое общее притяжение к центру — только чтобы сеть не уплывала за край.
            // Намеренно слабое: основную форму задают гравитационные центры категорий ниже.
            const dxCenter = width / 2 - this.x;
            const dyCenter = height / 2 - this.y;
            const distCenter = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter) || 1;
            if (distCenter > 20) {
                const centerForce = distCenter * 0.00010;
                this.vx += (dxCenter / distCenter) * centerForce;
                this.vy += (dyCenter / distCenter) * centerForce;
            }

            // Мягкая внутрикластерная сцепка: лёгкое притяжение к центроиду своей
            // категории. Намеренно слабое — основную форму графа задают пружины-рёбра
            // (force-directed), а это лишь не даёт одноимённым нодам разбегаться.
            if (typeof gardenCategoryCenters !== 'undefined') {
                const c = gardenCategoryCenters[this.idea.category];
                if (c) {
                    const dxc = c.x - this.x;
                    const dyc = c.y - this.y;
                    const dc = Math.sqrt(dxc * dxc + dyc * dyc) || 1;
                    if (dc > 12) {
                        const f = dc * 0.00024;
                        this.vx += (dxc / dc) * f;
                        this.vy += (dyc / dc) * f;
                    }
                }
            }
        } else {
            // Режим Сада: мягкий «ветерок» — органичное синусоидальное колыхание
            // вместо нервного дрожания. У каждого семени своя фаза (glowPhase).
            this.vx += Math.cos(this.glowPhase * 0.7) * 0.012 + (Math.random() - 0.5) * 0.02;
            this.vy += Math.sin(this.glowPhase * 0.9) * 0.012 + (Math.random() - 0.5) * 0.02;
        }

        // Ограничение максимальной скорости
        const maxSpeed = gardenMode === 'brain' ? 2.5 : 0.8;
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (speed > maxSpeed) {
            this.vx = (this.vx / speed) * maxSpeed;
            this.vy = (this.vy / speed) * maxSpeed;
        }

        // Перемещение
        this.x += this.vx;
        this.y += this.vy;

        // Сопротивление среды (затухание)
        const friction = gardenMode === 'brain' ? 0.94 : 0.98;
        this.vx *= friction;
        this.vy *= friction;

        this.glowPhase += 0.015;

        // Упругий отскок от краев холста
        const margin = this.radius + 20;
        if (this.x < margin) { this.x = margin; this.vx *= -0.5; }
        if (this.x > width - margin) { this.x = width - margin; this.vx *= -0.5; }
        if (this.y < margin) { this.y = margin; this.vy *= -0.5; }
        if (this.y > height - margin) { this.y = height - margin; this.vy *= -0.5; }

        // Интерактивное воздействие курсора мыши (искривление сети)
        if (gardenIsMouseIn) {
            const dx = gardenMouseX - this.x;
            const dy = gardenMouseY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const warpRadius = 130;

            if (dist < warpRadius && dist > 0) {
                const force = (warpRadius - dist) / warpRadius;
                if (gardenMode === 'brain') {
                    // В режиме Мозга курсор мягко притягивает или прогибает сеть, создавая интерактивный объем
                    this.vx += (dx / dist) * force * 0.12;
                    this.vy += (dy / dist) * force * 0.12;
                } else {
                    // В режиме Сада сферы разбегаются от курсора
                    this.vx -= (dx / dist) * force * 0.15;
                    this.vy -= (dy / dist) * force * 0.15;
                }
            }
        }

        // Анимация масштабирования при ховере
        const isHovered = (gardenHoveredNode === this);
        if (isHovered) {
            this.hoverProgress += (1 - this.hoverProgress) * 0.2;
        } else {
            this.hoverProgress += (0 - this.hoverProgress) * 0.15;
        }
        this.radius = this.baseRadius + this.hoverProgress * 4.5;

        // Обновление световой волны
        if (this.rippleOpacity > 0.01) {
            this.rippleRadius += 2.0;
            this.rippleOpacity *= 0.92;
        } else {
            this.rippleOpacity = 0;
        }
    }

    draw(ctx) {
        if (this.opacity < 0.01) return;

        const pulse = Math.sin(this.glowPhase) * 0.12 + 0.88;
        const currentRadius = this.radius;
        const alpha = this.opacity;

        ctx.save();
        ctx.globalAlpha = alpha;

        // 1. Световая волна импульса (Ripple)
        if (this.rippleOpacity > 0) {
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 1.0 + this.rippleOpacity * 1.5;
            ctx.globalAlpha = alpha * this.rippleOpacity;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.rippleRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.globalAlpha = alpha;

        // 2. Спин-орбита атома (тонкий вращающийся эллипс)
        if (gardenMode === 'brain') {
            ctx.strokeStyle = this.color + "1e"; // ~11% непрозрачности
            ctx.lineWidth = 0.6;
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.glowPhase * 0.35); // медленное вращение
            ctx.scale(1.4, 0.4); // сплющенный эллипс
            ctx.beginPath();
            ctx.arc(0, 0, currentRadius * 1.6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 2.5. Живое цветение семени — мягкий радиальный ореол (в Саду ярче, «светлячки»)
        const bloomBase = (gardenMode === 'brain') ? 2.6 : 3.4;
        const bloomR = currentRadius * (bloomBase + this.hoverProgress * 1.5) * pulse;
        const bloomGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, bloomR);
        bloomGrad.addColorStop(0, this.color + "44");
        bloomGrad.addColorStop(0.4, this.color + "18");
        bloomGrad.addColorStop(1, this.color + "00");
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = bloomGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, bloomR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 3. Внешний неоновый ореол
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 1.0 + this.hoverProgress * 1.5;
        ctx.shadowBlur = 6 + this.hoverProgress * 8;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.stroke();

        // 4. Внутреннее светящееся ядро (чистый белый/акцентный свет)
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 4;
        ctx.shadowColor = "#ffffff";
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2.8 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // 3. Подпись идеи при наведении
        if (this.hoverProgress > 0.45) {
            ctx.shadowBlur = 0;
            ctx.font = `bold 9px 'Outfit', sans-serif`;
            ctx.fillStyle = this.color;
            ctx.textAlign = "center";
            ctx.fillText(this.idea.category.toUpperCase(), this.x, this.y - currentRadius - 8);
        }

        // Рисуем светящуюся белую рамку вокруг выбранной ноды
        if (typeof gardenSelectedNode !== 'undefined' && gardenSelectedNode === this) {
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.8;
            ctx.shadowBlur = 12;
            ctx.shadowColor = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }
}

// Динамическая пересборка синапсов (связей) между активными нейронами
function rebuildLinks() {
    // Режим Мозга — настоящий смысловой граф (рёбра по содержанию, не по близости пикселей).
    if (gardenMode === 'brain') { buildSemanticGraph(); return; }

    // Режим Сада — лёгкая геометрическая паутина по ближайшим соседям (без графа).
    gardenAdjacency = new Map();
    gardenLinks = [];
    const activeNodes = gardenNodes.filter(n => n.targetOpacity > 0.5);

    // Соединяем каждый нейрон с его ближайшими 2-3 соседями
    for (let i = 0; i < activeNodes.length; i++) {
        const n1 = activeNodes[i];
        const distances = [];
        
        for (let j = 0; j < activeNodes.length; j++) {
            if (i === j) continue;
            const n2 = activeNodes[j];
            
            // Если в режиме Мозга, отдаем приоритет связям внутри одной категории
            let categoryBonus = 1.0;
            if (gardenMode === 'brain' && n1.idea.category !== n2.idea.category) {
                categoryBonus = 1.6; // Делаем межквадрантные связи длиннее/слабее
            }

            const dx = n2.x - n1.x;
            const dy = n2.y - n1.y;
            const dist = Math.sqrt(dx * dx + dy * dy) * categoryBonus;
            distances.push({ node: n2, dist: dist });
        }

        // Сортируем по удаленности
        distances.sort((a, b) => a.dist - b.dist);
        
        // Берем 2 ближайшие ноды
        const nearest = distances.slice(0, 2);
        nearest.forEach(item => {
            const exists = gardenLinks.some(l => 
                (l.n1 === n1 && l.n2 === item.node) || (l.n1 === item.node && l.n2 === n1)
            );
            if (!exists) {
                gardenLinks.push({ n1: n1, n2: item.node, color: n1.color });
            }
        });
    }

    // Очищаем старые импульсы
    gardenPulses = [];
}

// Управление видимостью нод и лимитирование производительности
function updateNodeVisibility() {
    const searchInput = document.getElementById('search-input');
    const searchVal = searchInput ? searchInput.value.toLowerCase() : "";
    
    // Получаем текущую категорию фильтрации
    const filterCat = (typeof currentFilterCategory !== 'undefined') ? currentFilterCategory : "Все";
    
    const recentIdeaIds = new Set();
    
    // Фильтруем идеи по категории перед ограничением количества
    const filteredIdeas = ideas.filter(idea => {
        if (filterCat === "Все") return true;
        let ideaCat = idea.category;
        if (ideaCat === "Идея") ideaCat = "Идеи";
        else if (ideaCat === "Проект") ideaCat = "Проекты";
        else if (ideaCat === "Воспоминание") ideaCat = "Жизнь";
        else if (ideaCat === "Инсайт") ideaCat = "Шаблоны";
        
        let targetCat = filterCat;
        if (targetCat === "Идея") targetCat = "Идеи";
        else if (targetCat === "Проект") targetCat = "Проекты";
        
        return ideaCat === targetCat;
    });

    if (!searchVal) {
        // Показываем последние 80 мыслей из отфильтрованных
        const sorted = [...filteredIdeas].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        sorted.slice(0, 80).forEach(idea => recentIdeaIds.add(idea.id));
    }

    let visibilityChanged = false;

    gardenNodes.forEach(node => {
        const matchesSearch = searchVal && node.idea.text.toLowerCase().includes(searchVal);
        
        let matchesCategory = true;
        if (filterCat !== "Все") {
            let ideaCat = node.idea.category;
            if (ideaCat === "Идея") ideaCat = "Идеи";
            else if (ideaCat === "Проект") ideaCat = "Проекты";
            else if (ideaCat === "Воспоминание") ideaCat = "Жизнь";
            else if (ideaCat === "Инсайт") ideaCat = "Шаблоны";
            
            let targetCat = filterCat;
            if (targetCat === "Идея") targetCat = "Идеи";
            else if (targetCat === "Проект") targetCat = "Проекты";
            
            matchesCategory = (ideaCat === targetCat);
        }

        let shouldShow = false;

        if (searchVal) {
            shouldShow = matchesSearch && matchesCategory;
        } else {
            shouldShow = matchesCategory && recentIdeaIds.has(node.idea.id);
        }

        const target = shouldShow ? 1.0 : 0.0;
        if (node.targetOpacity !== target) {
            node.targetOpacity = target;
            visibilityChanged = true;
        }

        // Линейное сглаживание прозрачности
        node.opacity += (node.targetOpacity - node.opacity) * 0.12;
    });

    // Пересобираем сетку синапсов при смене состава нейронов
    if (visibilityChanged) {
        rebuildLinks();
    }
}

function initGarden() {
    gardenCanvas = document.getElementById('gardenCanvas');
    if (!gardenCanvas) return;
    
    gardenCtx = gardenCanvas.getContext('2d');
    
    if (gardenAnimationId) {
        cancelAnimationFrame(gardenAnimationId);
    }
    
    resizeGardenCanvas();
    
    // Создаем фоновые частицы адаптивной плотности
    const area = gardenCanvas.width * gardenCanvas.height;
    const density = Math.round(area / 7000);
    const numParticles = Math.min(Math.max(density, 35), 110);
    bgParticles = Array.from({ length: numParticles }, () => new BackgroundParticle(gardenCanvas.width, gardenCanvas.height));
    
    gardenActiveHub = null;
    gardenDraggedNode = null;
    
    // Создаем ноды
    gardenNodes = ideas.map(idea => new IdeaNode(idea, gardenCanvas.width, gardenCanvas.height));
    
    // Принудительно инициализируем видимость и строим связи
    updateNodeVisibility();
    rebuildLinks();
    
    // Настраиваем слушатели событий мыши/тача
    if (!gardenListenersAdded) {
        gardenCanvas.addEventListener('mousedown', handleGardenMouseDown);
        gardenCanvas.addEventListener('mousemove', handleGardenMouseMove);
        gardenCanvas.addEventListener('mouseup', handleGardenMouseUp);
        gardenCanvas.addEventListener('mouseleave', handleGardenMouseLeave);
        gardenCanvas.addEventListener('click', handleGardenClick);
        
        gardenCanvas.addEventListener('touchstart', handleGardenTouchStart, { passive: false });
        gardenCanvas.addEventListener('touchmove', handleGardenTouchMove, { passive: false });
        gardenCanvas.addEventListener('touchend', handleGardenTouchEnd, { passive: false });
        gardenListenersAdded = true;
    }
    
    window.removeEventListener('resize', resizeGardenCanvas);
    window.addEventListener('resize', resizeGardenCanvas);
    
    animateGarden();
}

function resizeGardenCanvas() {
    if (!gardenCanvas) return;
    const container = gardenCanvas.parentElement;
    if (container) {
        gardenCanvas.width = container.clientWidth;
        gardenCanvas.height = container.clientHeight;
    }
}

function handleGardenMouseDown(e) {
    if (!gardenCanvas) return;
    const rect = gardenCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    
    gardenDragStartX = mx;
    gardenDragStartY = my;

    // Ищем ближайший нейрон под курсором в пределах 25px
    let nearestNode = null;
    let minDist = 25;
    
    gardenNodes.forEach(node => {
        if (node.opacity < 0.1) return;
        const dx = mx - node.x;
        const dy = my - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
            minDist = dist;
            nearestNode = node;
        }
    });

    if (nearestNode) {
        gardenDraggedNode = nearestNode;
        // Мягкий Lo-Fi клик для интерактива
        try { SoundSynth.playClick(); } catch(err) {}
    }
}

function handleGardenMouseMove(e) {
    if (!gardenCanvas) return;
    const rect = gardenCanvas.getBoundingClientRect();
    gardenMouseX = e.clientX - rect.left;
    gardenMouseY = e.clientY - rect.top;
    gardenIsMouseIn = true;
    
    // Если перетаскиваем ноду
    if (gardenDraggedNode) {
        gardenDraggedNode.x = gardenMouseX;
        gardenDraggedNode.y = gardenMouseY;
        gardenDraggedNode.vx = 0;
        gardenDraggedNode.vy = 0;
        return;
    }

    // Иначе проверяем обычный ховер
    let foundNode = null;
    for (let node of gardenNodes) {
        if (node.opacity < 0.1) continue;
        const dx = gardenMouseX - node.x;
        const dy = gardenMouseY - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < node.radius + 15) {
            foundNode = node;
            break;
        }
    }
    
    gardenHoveredNode = foundNode;
    
    // Курсор pointer при наведении на нейрон
    gardenCanvas.style.cursor = foundNode ? 'pointer' : 'default';
    
    updateGardenTooltip();
}

function handleGardenMouseUp() {
    gardenDraggedNode = null;
}

function handleGardenMouseLeave() {
    gardenIsMouseIn = false;
    gardenHoveredNode = null;
    gardenDraggedNode = null;
    updateGardenTooltip();
}

function handleGardenClick() {
    const rect = gardenCanvas.getBoundingClientRect();
    const dx = gardenMouseX - gardenDragStartX;
    const dy = gardenMouseY - gardenDragStartY;
    const dragDist = Math.sqrt(dx*dx + dy*dy);
    
    // Если это был чистый клик без перетаскивания
    if (dragDist < 5 && gardenHoveredNode) {
        gardenSelectedNode = gardenHoveredNode; // Выбираем ноду
        // Сад → Оракул (вдохновение); Мозг → связанные мысли (анализ)
        if (gardenMode === 'brain') {
            showRelatedThoughts(gardenHoveredNode);
        } else {
            flipOracleCard(gardenHoveredNode.idea);
        }
    }
}

// ===== РЕЖИМ МОЗГА: реальный граф мыслей ==========================================
// Узлы — мысли, рёбра — взвешенные смысловые связи (та же категория + общие слова-основы).
// Граф строится один раз в buildSemanticGraph() и служит источником правды для:
//   • отрисовки синапсов (толщина/яркость ∝ вес ребра),
//   • force-directed раскладки (длина пружины короче для сильных связей),
//   • панели связанных мыслей (обход соседей по списку смежности).

const GARDEN_STOPWORDS = new Set(['что','как','это','для','или','при','без','над','под','the','and','что-то','меня','мной','если','чтобы','когда','тоже','есть','быть','свой','этот','очень']);

// Слова-основы текста: режем пунктуацию, выкидываем короткие/стоп-слова, грубо стеммим
// (отбрасываем 2 последних символа — снимает падежные окончания). Дедуп через Set.
function gardenStemTokens(text) {
    const toks = (text || '').toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter(w => w.length > 3 && !GARDEN_STOPWORDS.has(w))
        .map(w => w.substring(0, Math.max(4, w.length - 2)));
    return [...new Set(toks)];
}

// Вес ребра между двумя мыслями: +2 за общую категорию, +1 за каждое совпавшее слово-основу.
function gardenEdgeWeight(catA, tokSetA, catB, tokensB) {
    let w = (catA === catB) ? 2 : 0;
    for (const t of tokensB) { if (tokSetA.has(t)) w += 1; }
    return w;
}

// Строит взвешенный граф над активными нейронами. Чтобы не получить «волосяной шар»,
// у каждого узла оставляем top-K самых сильных рёбер; ребро выживает, если попало
// в top-K хотя бы одного из концов (взаимный kNN). Заполняет gardenLinks и gardenAdjacency.
function buildSemanticGraph() {
    gardenAdjacency = new Map();
    const nodes = gardenNodes.filter(n => n.targetOpacity > 0.5 && n.idea && !n.idea.isQuestion);
    const tokens = nodes.map(n => gardenStemTokens(n.idea.text));
    const tokenSets = tokens.map(t => new Set(t));

    const K = 4, MIN_WEIGHT = 1;
    const cand = nodes.map(() => []); // i → [{j, w}]
    for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
            const w = gardenEdgeWeight(nodes[i].idea.category, tokenSets[i], nodes[j].idea.category, tokens[j]);
            if (w >= MIN_WEIGHT) { cand[i].push({ j, w }); cand[j].push({ j: i, w }); }
        }
    }

    const links = [];
    const seen = new Set();
    for (let i = 0; i < nodes.length; i++) {
        cand[i].sort((a, b) => b.w - a.w);
        cand[i].slice(0, K).forEach(({ j, w }) => {
            const a = Math.min(i, j), b = Math.max(i, j);
            const key = a + ':' + b;
            if (seen.has(key)) return;
            seen.add(key);
            links.push({ n1: nodes[a], n2: nodes[b], color: nodes[a].color, weight: w });
        });
    }

    // Список смежности из финальных рёбер — панель показывает ровно те связи, что нарисованы.
    links.forEach(l => {
        if (!gardenAdjacency.has(l.n1.idea.id)) gardenAdjacency.set(l.n1.idea.id, []);
        if (!gardenAdjacency.has(l.n2.idea.id)) gardenAdjacency.set(l.n2.idea.id, []);
        gardenAdjacency.get(l.n1.idea.id).push({ idea: l.n2.idea, weight: l.weight });
        gardenAdjacency.get(l.n2.idea.id).push({ idea: l.n1.idea, weight: l.weight });
    });

    gardenLinks = links;
    gardenPulses = [];
}

// Соседи мысли в графе: читаем список смежности. Фолбэк (граф ещё не построен) —
// считаем на лету тем же весом, чтобы результат совпадал с графовым.
function findRelatedThoughts(idea, limit = 6) {
    if (!idea) return [];
    if (gardenAdjacency.has(idea.id)) {
        return [...gardenAdjacency.get(idea.id)].sort((a, b) => b.weight - a.weight).slice(0, limit);
    }
    if (typeof ideas === 'undefined') return [];
    const tokSet = new Set(gardenStemTokens(idea.text));
    const scored = [];
    ideas.forEach(other => {
        if (!other || other.id === idea.id || other.isQuestion) return;
        const w = gardenEdgeWeight(idea.category, tokSet, other.category, gardenStemTokens(other.text));
        if (w > 0) scored.push({ idea: other, weight: w });
    });
    scored.sort((a, b) => b.weight - a.weight);
    return scored.slice(0, limit);
}

function showRelatedThoughts(node) {
    if (!node || !node.idea) return;
    gardenSelectedNode = node;
    gardenActiveHub = node; // подсветит синапсы этого узла в drawGardenConnections
    try { SoundSynth.playClick(); } catch (e) {}
    renderGardenRelatedPanel(node.idea, findRelatedThoughts(node.idea, 6));
}

// «Сила связи» точками: вес ребра 1..5+ → ●○○○○ … ●●●●●
function gardenStrengthDots(weight, color) {
    const filled = Math.max(1, Math.min(5, Math.round(weight)));
    return `<span title="Сила связи: ${weight}" style="color:${color}; letter-spacing:1px;">${'●'.repeat(filled)}<span style="opacity:0.25;">${'●'.repeat(5 - filled)}</span></span>`;
}

function renderGardenRelatedPanel(idea, related) {
    const panel = document.getElementById('garden-related-panel');
    if (!panel) return;
    const col = (typeof categoryColors !== 'undefined' && categoryColors[idea.category]) ? categoryColors[idea.category] : '#a855f7';
    const safeText = escapeHTML(idea.text.substring(0, 160)) + (idea.text.length > 160 ? '…' : '');
    let html = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; margin-bottom:0.6rem;">
            <span style="font-size:0.7rem; font-weight:700; color:${col}; text-transform:uppercase; letter-spacing:0.04em;">🧠 ${escapeHTML(idea.category || '—')}</span>
            <button onclick="closeGardenRelatedPanel()" title="Закрыть" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:1rem; line-height:1; padding:0;">✕</button>
        </div>
        <div style="font-size:0.85rem; line-height:1.4; color:#f3f4f6; padding-bottom:0.6rem; border-bottom:1px solid rgba(255,255,255,0.08);">${safeText}</div>`;
    if (related.length) {
        html += `<div style="font-size:0.68rem; color:var(--text-muted); margin:0.6rem 0 0.4rem;">Связи в графе (${related.length})</div>`;
        related.forEach(({ idea: r, weight }) => {
            const rc = (typeof categoryColors !== 'undefined' && categoryColors[r.category]) ? categoryColors[r.category] : '#a855f7';
            const rt = escapeHTML(r.text.substring(0, 90)) + (r.text.length > 90 ? '…' : '');
            html += `
                <div onclick="focusRelatedThought('${escAttr(r.id)}')" style="cursor:pointer; padding:0.5rem 0.6rem; margin-bottom:0.35rem; background:rgba(255,255,255,0.03); border-left:2px solid ${rc}; border-radius:0 8px 8px 0;" onmouseover="this.style.background='rgba(255,255,255,0.07)'" onmouseout="this.style.background='rgba(255,255,255,0.03)'">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
                        <span style="font-size:0.62rem; color:${rc}; font-weight:600;">${escapeHTML(r.category || '—')}</span>
                        <span style="font-size:0.55rem;">${gardenStrengthDots(weight, rc)}</span>
                    </div>
                    <div style="font-size:0.78rem; line-height:1.35; color:#e5e7eb; margin-top:0.15rem;">${rt}</div>
                </div>`;
        });
    } else {
        html += `<div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.6rem;">Узел изолирован — связей в графе пока нет. Чем больше записей по теме, тем плотнее сеть.</div>`;
    }
    html += `<button onclick="askBrainAboutThought('${escAttr(idea.id)}')" style="width:100%; margin-top:0.7rem; padding:0.5rem; font-size:0.78rem; background:rgba(139,92,246,0.15); border:1px solid rgba(139,92,246,0.45); border-radius:10px; color:#c084fc; cursor:pointer;">🧠 Спросить мозг об этом</button>`;
    panel.innerHTML = html;
    panel.style.display = 'block';
}

function focusRelatedThought(id) {
    const node = gardenNodes.find(n => n.idea && n.idea.id === id);
    if (node) showRelatedThoughts(node);
}

function closeGardenRelatedPanel() {
    const panel = document.getElementById('garden-related-panel');
    if (panel) panel.style.display = 'none';
    gardenActiveHub = null;
    gardenSelectedNode = null;
}

// Кнопка «Спросить мозг об этом»: уводит в Архив, подставляет вопрос и запускает ИИ-Мозг
function askBrainAboutThought(id) {
    const idea = (typeof ideas !== 'undefined') ? ideas.find(i => i.id === id) : null;
    if (!idea) return;
    const snippet = (idea.text || '').substring(0, 80);
    closeGardenRelatedPanel();
    if (typeof switchTab === 'function') switchTab('archive');
    const input = document.getElementById('thought-input');
    if (input) input.value = `Что у меня есть по теме: "${snippet}"?`;
    if (typeof askDigitalBrain === 'function') askDigitalBrain();
}

window.focusRelatedThought = focusRelatedThought;
window.closeGardenRelatedPanel = closeGardenRelatedPanel;
window.askBrainAboutThought = askBrainAboutThought;

function handleGardenTouchStart(e) {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    const rect = gardenCanvas.getBoundingClientRect();
    const mx = touch.clientX - rect.left;
    const my = touch.clientY - rect.top;
    
    gardenMouseX = mx;
    gardenMouseY = my;
    gardenDragStartX = mx;
    gardenDragStartY = my;
    gardenIsMouseIn = true;
    
    let nearestNode = null;
    let minDist = 35;
    
    gardenNodes.forEach(node => {
        if (node.opacity < 0.1) return;
        const dx = mx - node.x;
        const dy = my - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
            minDist = dist;
            nearestNode = node;
        }
    });

    if (nearestNode) {
        gardenDraggedNode = nearestNode;
        try { SoundSynth.playClick(); } catch(err) {}
    }
    if (e.cancelable) e.preventDefault();
}

function handleGardenTouchMove(e) {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    const rect = gardenCanvas.getBoundingClientRect();
    gardenMouseX = touch.clientX - rect.left;
    gardenMouseY = touch.clientY - rect.top;
    gardenIsMouseIn = true;
    
    if (gardenDraggedNode) {
        gardenDraggedNode.x = gardenMouseX;
        gardenDraggedNode.y = gardenMouseY;
        gardenDraggedNode.vx = 0;
        gardenDraggedNode.vy = 0;
    } else {
        let foundNode = null;
        for (let node of gardenNodes) {
            if (node.opacity < 0.1) continue;
            const dx = gardenMouseX - node.x;
            const dy = gardenMouseY - node.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < node.radius + 20) {
                foundNode = node;
                break;
            }
        }
        gardenHoveredNode = foundNode;
    }
    updateGardenTooltip();
    if (e.cancelable) e.preventDefault();
}

function handleGardenTouchEnd(e) {
    const dx = gardenMouseX - gardenDragStartX;
    const dy = gardenMouseY - gardenDragStartY;
    const dragDist = Math.sqrt(dx*dx + dy*dy);
    
    if (dragDist < 8 && gardenHoveredNode) {
        gardenSelectedNode = gardenHoveredNode;
        if (gardenMode === 'brain') {
            showRelatedThoughts(gardenHoveredNode);
        } else {
            flipOracleCard(gardenHoveredNode.idea);
        }
    }

    gardenDraggedNode = null;
    gardenIsMouseIn = false;
    gardenHoveredNode = null;
    updateGardenTooltip();
    if (e.cancelable) e.preventDefault();
}

function updateGardenTooltip() {
    const tooltip = document.getElementById('garden-tooltip');
    if (!tooltip) return;
    
    if (gardenHoveredNode) {
        const idea = gardenHoveredNode.idea;
        tooltip.innerHTML = `
            <div style="font-weight: 700; font-family: 'Outfit', sans-serif; color: ${categoryColors[idea.category]}; margin-bottom: 0.25rem;">
                ${idea.category}
            </div>
            <div style="font-size: 0.8rem; line-height: 1.35; color: #f3f4f6;">
                ${escapeHTML(idea.text.substring(0, 110))}${idea.text.length > 110 ? '...' : ''}
            </div>
            <div style="font-size: 0.65rem; color: var(--text-muted); margin-top: 0.5rem; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 0.3rem;">
                🖱️ Зажми и тащи, чтобы гнуть сеть
                <br>${gardenMode === 'brain' ? '🧠 Кликни — связанные мысли' : '👉 Кликни — совет Оракула'}
            </div>
        `;
        tooltip.style.left = `${gardenMouseX + 15}px`;
        tooltip.style.top = `${gardenMouseY + 15}px`;
        tooltip.style.display = "block";
    } else {
        tooltip.style.display = "none";
    }
}

function animateGarden() {
    const currentTab = document.querySelector('.tab-content.active');
    if (!currentTab || currentTab.id !== 'tab-oracle') {
        if (gardenAnimationId) cancelAnimationFrame(gardenAnimationId);
        return;
    }

    gardenCtx.clearRect(0, 0, gardenCanvas.width, gardenCanvas.height);
    
    // Обновляем видимость и прозрачность
    updateNodeVisibility();
    
    // Отрисовываем сетку
    drawGardenGrid();

    // Обновляем и рисуем фоновые частицы созвездий
    bgParticles.forEach(p => {
        p.update(gardenCanvas.width, gardenCanvas.height);
        p.draw(gardenCtx);
    });
    drawBgConnections();

    // В режиме Мозга сразу считаем центры категорий и рисуем мягкие «туманности»
    // кластеров под сетью — это и даёт ультра-объём, и наглядно показывает доли.
    if (gardenMode === 'brain') {
        computeCategoryCenters(gardenCanvas.width, gardenCanvas.height);
        drawClusterAuras();
    }

    // Физика пружинных связей (только в режиме Мозга)
    if (gardenMode === 'brain') {
        const isMobile = gardenCanvas.width < 768;
        const restBase = isMobile ? 68 : 100;  // Базовая длина пружины-синапса
        const restMin = isMobile ? 40 : 54;    // Сильные связи стягиваются плотнее

        gardenLinks.forEach(link => {
            const dx = link.n2.x - link.n1.x;
            const dy = link.n2.y - link.n1.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;

            // Длина покоя зависит от веса ребра: чем крепче смысловая связь, тем короче
            // пружина — force-directed раскладка стягивает родственные мысли в кластер.
            const restLength = Math.max(restMin, restBase - (link.weight || 1) * 8);
            const k = 0.0035;      // Жесткость связи
            const force = (dist - restLength) * k;
            
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            
            if (link.n1 !== gardenDraggedNode) {
                link.n1.vx += fx;
                link.n1.vy += fy;
            }
            if (link.n2 !== gardenDraggedNode) {
                link.n2.vx -= fx;
                link.n2.vy -= fy;
            }
        });

        // Взаимное отталкивание нод (чтобы они не слипались как магниты).
        // Усилено + добавлен «дальний» мягкий радиус, чтобы кластеры дышали,
        // а не схлопывались в плотный комок.
        const minDistBonus = isMobile ? 30 : 52;
        for (let i = 0; i < gardenNodes.length; i++) {
            for (let j = i + 1; j < gardenNodes.length; j++) {
                const n1 = gardenNodes[i];
                const n2 = gardenNodes[j];
                if (n1.opacity < 0.15 || n2.opacity < 0.15) continue;

                const dx = n2.x - n1.x;
                const dy = n2.y - n1.y;
                const dist = Math.sqrt(dx * dx + dy * dy) || 1;

                const minDist = n1.radius + n2.radius + minDistBonus;
                if (dist < minDist) {
                    // Близкая зона: жёсткое расталкивание, чтобы ноды не перекрывались
                    const force = (minDist - dist) * 0.075;
                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;
                    if (n1 !== gardenDraggedNode) { n1.vx -= fx; n1.vy -= fy; }
                    if (n2 !== gardenDraggedNode) { n2.vx += fx; n2.vy += fy; }
                } else if (dist < minDist * 2.2) {
                    // Дальняя зона: лёгкое «дыхание», разводит ноды одной категории
                    const force = 0.06 / dist;
                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;
                    if (n1 !== gardenDraggedNode) { n1.vx -= fx; n1.vy -= fy; }
                    if (n2 !== gardenDraggedNode) { n2.vx += fx; n2.vy += fy; }
                }
            }
        }

        // Случайный запуск электрических импульсов по сети
        if (gardenLinks.length > 0 && Math.random() < 0.05) {
            const link = gardenLinks[Math.floor(Math.random() * gardenLinks.length)];
            gardenPulses.push(new SignalPulse(link.n1, link.n2, link.color));
        }
    }

    // Отрисовываем связи-синапсы
    drawGardenConnections();

    // Обновляем и рисуем импульсы
    if (gardenMode === 'brain') {
        gardenPulses = gardenPulses.filter(pulse => {
            const finished = pulse.update();
            if (finished) {
                // Импульс достиг цели! Запускаем световую волну на целевом нейроне
                pulse.n2.fire();
            } else {
                pulse.draw(gardenCtx);
            }
            return !finished;
        });
    }

    // Обновляем физику и рендерим сами нейроны
    gardenNodes.forEach(node => {
        if (node.opacity < 0.01) return;
        node.update(gardenCanvas.width, gardenCanvas.height);
        node.draw(gardenCtx);
    });

    gardenAnimationId = requestAnimationFrame(animateGarden);
}

function drawGardenGrid() {
    const gridSize = 45;
    gardenCtx.save();
    gardenCtx.strokeStyle = "rgba(255, 255, 255, 0.012)";
    gardenCtx.lineWidth = 1;
    
    for (let x = 0; x < gardenCanvas.width; x += gridSize) {
        gardenCtx.beginPath();
        gardenCtx.moveTo(x, 0);
        gardenCtx.lineTo(x, gardenCanvas.height);
        gardenCtx.stroke();
    }
    for (let y = 0; y < gardenCanvas.height; y += gridSize) {
        gardenCtx.beginPath();
        gardenCtx.moveTo(0, y);
        gardenCtx.lineTo(gardenCanvas.width, y);
        gardenCtx.stroke();
    }
    gardenCtx.restore();
}

function drawBgConnections() {
    if (!bgParticles || bgParticles.length === 0) return;
    const maxDist = 95;
    
    // Connect bg particles together
    for (let i = 0; i < bgParticles.length; i++) {
        const p1 = bgParticles[i];
        for (let j = i + 1; j < bgParticles.length; j++) {
            const p2 = bgParticles[j];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < maxDist) {
                const alpha = (1.0 - (dist / maxDist)) * 0.14;
                gardenCtx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
                gardenCtx.lineWidth = 0.55;
                gardenCtx.beginPath();
                gardenCtx.moveTo(p1.x, p1.y);
                gardenCtx.lineTo(p2.x, p2.y);
                gardenCtx.stroke();
            }
        }
        
        // Connect bg particles to closest main nodes if they are visible
        gardenNodes.forEach(node => {
            if (node.opacity < 0.15) return;
            const dx = node.x - p1.x;
            const dy = node.y - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 115) {
                const alpha = (1.0 - (dist / 115)) * 0.16 * node.opacity;
                
                // Преобразуем hex-цвет в rgba
                let color = node.color;
                let opacityHex = Math.floor(alpha * 255).toString(16).padStart(2, '0');
                gardenCtx.strokeStyle = `${color}${opacityHex}`;
                gardenCtx.lineWidth = 0.65;
                gardenCtx.beginPath();
                gardenCtx.moveTo(p1.x, p1.y);
                gardenCtx.lineTo(node.x, node.y);
                gardenCtx.stroke();
            }
        });

        // Connect bg particles to mouse if close
        if (gardenIsMouseIn) {
            const dx = gardenMouseX - p1.x;
            const dy = gardenMouseY - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 125) {
                const alpha = (1.0 - (dist / 125)) * 0.25;
                gardenCtx.strokeStyle = `rgba(139, 92, 246, ${alpha})`; // Фиолетовое свечение от курсора
                gardenCtx.lineWidth = 0.75;
                gardenCtx.beginPath();
                gardenCtx.moveTo(p1.x, p1.y);
                gardenCtx.lineTo(gardenMouseX, gardenMouseY);
                gardenCtx.stroke();
            }
        }
    }
}

function drawGardenConnections() {
    gardenCtx.save();
    const isBrain = (gardenMode === 'brain');
    
    if (isBrain) {
        // Рисуем тонкие, высокотехнологичные синапсы
        gardenLinks.forEach(link => {
            if (link.n1.opacity < 0.05 || link.n2.opacity < 0.05) return;
            
            const dx = link.n2.x - link.n1.x;
            const dy = link.n2.y - link.n1.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            
            // Мягкое растворение при натяжении
            const maxLinkDist = 260;
            const sameCat = link.n1.idea && link.n2.idea && link.n1.idea.category === link.n2.idea.category;
            // Яркость и толщина ребра ∝ его весу в графе — сильные связи видно сразу.
            const w = link.weight || 1;
            const baseAlpha = Math.min(0.52, 0.14 + w * 0.07);
            let alpha = Math.max(0, (maxLinkDist - dist) / maxLinkDist) * baseAlpha * link.n1.opacity * link.n2.opacity;
            let lineW = 0.7 + Math.min(2.2, w * 0.32);

            // Активный узел (клик в режиме Мозга): его синапсы ярче, остальные приглушены
            if (gardenActiveHub) {
                if (link.n1 === gardenActiveHub || link.n2 === gardenActiveHub) {
                    alpha = Math.min(0.95, alpha * 2.6);
                    lineW += 0.9;
                } else {
                    alpha *= 0.28;
                }
            }

            if (alpha > 0) {
                const grad = gardenCtx.createLinearGradient(link.n1.x, link.n1.y, link.n2.x, link.n2.y);
                grad.addColorStop(0, link.n1.color);
                grad.addColorStop(1, link.n2.color);

                gardenCtx.strokeStyle = grad;
                gardenCtx.lineWidth = lineW;
                gardenCtx.globalAlpha = alpha;
                if (sameCat) { gardenCtx.shadowBlur = 6; gardenCtx.shadowColor = link.n1.color; }

                gardenCtx.beginPath();
                gardenCtx.moveTo(link.n1.x, link.n1.y);
                gardenCtx.lineTo(link.n2.x, link.n2.y);
                gardenCtx.stroke();
                gardenCtx.shadowBlur = 0;
            }
        });
    } else {
        // Режим Сада: прорисовываем очень легкие паутинные связи при сближении
        for (let i = 0; i < gardenNodes.length; i++) {
            for (let j = i + 1; j < gardenNodes.length; j++) {
                const n1 = gardenNodes[i];
                const n2 = gardenNodes[j];
                
                if (n1.opacity < 0.05 || n2.opacity < 0.05) continue;
                
                const dx = n2.x - n1.x;
                const dy = n2.y - n1.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                const maxDist = 160;
                if (dist < maxDist) {
                    // Тёплые, более заметные нити-усики между близкими семенами (было слишком блёкло)
                    const alpha = ((maxDist - dist) / maxDist) * 0.16 * n1.opacity * n2.opacity;
                    const grad = gardenCtx.createLinearGradient(n1.x, n1.y, n2.x, n2.y);
                    grad.addColorStop(0, n1.color);
                    grad.addColorStop(1, n2.color);

                    gardenCtx.strokeStyle = grad;
                    gardenCtx.lineWidth = 1.1;
                    gardenCtx.globalAlpha = alpha;
                    gardenCtx.shadowBlur = 4;
                    gardenCtx.shadowColor = n1.color;
                    gardenCtx.beginPath();
                    gardenCtx.moveTo(n1.x, n1.y);
                    gardenCtx.lineTo(n2.x, n2.y);
                    gardenCtx.stroke();
                    gardenCtx.shadowBlur = 0;
                }
            }
        }
    }
    gardenCtx.restore();
}

function changeGardenMode(mode) {
    try { SoundSynth.playClick(); } catch(e) {}
    gardenMode = mode;
    gardenActiveHub = null;

    // Прячем панель связей и обновляем подсказку под назначение режима
    const relPanel = document.getElementById('garden-related-panel');
    if (relPanel) relPanel.style.display = 'none';
    const hint = document.getElementById('garden-hint');
    if (hint) {
        hint.innerHTML = (mode === 'brain')
            ? '🧠 Кликни по нейрону — увидишь связанные мысли. Зажми и тащи, чтобы гнуть сеть.'
            : '🌱 Кликни по семечку — совет Оракула. Зажми и тащи, чтобы менять форму сада.';
    }

    // Rebuild links for the new mode
    rebuildLinks();
    
    const floatBtn = document.getElementById('btn-mode-float');
    const brainBtn = document.getElementById('btn-mode-brain');
    if (floatBtn && brainBtn) {
        if (mode === 'float') {
            floatBtn.classList.add('active');
            floatBtn.style.background = 'rgba(255, 255, 255, 0.08)';
            floatBtn.style.color = '#ffffff';
            brainBtn.classList.remove('active');
            brainBtn.style.background = 'transparent';
            brainBtn.style.color = 'var(--text-muted)';
        } else {
            brainBtn.classList.add('active');
            brainBtn.style.background = 'rgba(255, 255, 255, 0.08)';
            brainBtn.style.color = '#ffffff';
            floatBtn.classList.remove('active');
            floatBtn.style.background = 'transparent';
            floatBtn.style.color = 'var(--text-muted)';
        }
    }
}

function filterFromGardenLegend(catName) {
    try { SoundSynth.playClick(); } catch(e) {}
    
    if (currentFilterCategory === catName) {
        currentFilterCategory = "Все";
    } else {
        currentFilterCategory = catName;
    }
    
    // Обновляем визуальный выбор в легенде и чипсах таймлайна
    if (typeof renderCategoryPills === 'function') {
        renderCategoryPills();
    }
    
    // Синхронизируем фильтр таймлайна
    if (typeof renderIdeas === 'function') {
        renderIdeas();
    }
    
    // Обновляем ноды на Canvas
    updateNodeVisibility();
}
window.filterFromGardenLegend = filterFromGardenLegend;