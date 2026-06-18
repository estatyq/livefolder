// Данные по умолчанию и встроенные прототипы
let feedProjects = [
            {
                id: "feed-1",
                text: "Создать умный горшок для цветов с характером (Florasphere). Он отображает эмоции на OLED-экранчике в зависимости от влажности почвы и ворчит, если вы забыли его полить.",
                category: "Идея",
                creator: "@artem_iot",
                likes: 42,
                teamSpecs: {
                    designer: "🎨 Дизайнер:\nМилый пиксель-арт для выражений лица цветка (веселый, грустный, злой, сонный). Корпус в виде минималистичной белой сферы с матовым LED-ободком снизу. Мобильный интерфейс в мягких пастельных зеленых тонах с карточками Bento Box.",
                    programmer: "💻 Программист:\nПлата ESP32 (Wi-Fi), датчик влажности почвы емкостный v1.2, дисплей SSD1306 0.96''. Прошивка на Arduino C++ отправляет телеметрию по MQTT на Node.js бэкенд, база данных SQLite.",
                    pm: "📋 Проджект-менеджер:\nПлан сборки: 1. Прошивка ESP32 и чтение датчика (3 дня). 2. Сборка корпуса и монтаж OLED (2 дня). 3. Веб-интерфейс графиков влажности и статус полива (2 дня)."
                }
            },
            {
                id: "feed-2",
                text: "P2P библиотека настольных игр (GameShare). Сервис, где соседи могут обмениваться редкими настолками, оставлять залог через Escrow и вести рейтинг бережности игроков.",
                category: "Проект",
                creator: "@sveta_games",
                likes: 89,
                teamSpecs: {
                    designer: "🎨 Дизайнер:\nЯркий плиточный UI с крупными обложками настольных игр. Цвета: насыщенный фиолетовый и солнечный желтый. Вкладки: Карта доступных игр, Моя полка, Мои обмены.",
                    programmer: "💻 Программист:\nReact Native (Expo), Node.js, PostgreSQL. Интеграция Stripe Connect для холдирования залога за коробку игры. Чат на WebSockets для согласования встреч со соседями.",
                    pm: "📋 Проджект-менеджер:\nMVP на 2 недели: Отсекаем сложные алгоритмы репутации. Делаем только добавление игр в профиль, карту объявлений и простой чат."
                }
            },
            {
                id: "feed-3",
                text: "Интерактивный аудио-гид, озвучивающий историю зданий города голосами исторических личностей (например, Петр I рассказывает про Эрмитаж). Запускается по GPS при приближении к памятнику.",
                category: "Проекты",
                creator: "@max_history",
                likes: 124,
                teamSpecs: {
                    designer: "🎨 Дизайнер:\nИнтерфейс в духе старинной карты из пергамента с неоновыми светящимися путями. Аудио-плеер оформлен в виде винтажного граммофона. Шрифт с засечками Playfair Display.",
                    programmer: "💻 Программист:\nReact Native, Mapbox SDK для отслеживания геозон (Geofencing). Бэкенд на FastAPI, синтез голоса с помощью кастомных моделей ElevenLabs (Voice Cloning по аудио-записям актеров).",
                    pm: "📋 Проджект-менеджер:\nMVP делаем строго для одного исторического маршрута из 5 точек. Это позволит записать качественный аудиоматериал и проверить GPS-триггеры."
                }
            }
        ];;
const defaultReferences = `Мобильные приложения: React Native (Expo router, SQLite для оффлайн).
Бэкенд: Python (FastAPI, SQLAlchemy, PostgreSQL напрямую).
При генерации кода в Sandbox выдавай ОДИН автономный HTML файл со стилями из дизайн-системы, чистым JS, интерактивностью и локальными тестовыми данными.
`;

        // Стартовые демо-идеи
        const defaultIdeas = [
            {
                id: "1",
                text: "Я — разработчик интерфейсов и изобретатель цифровых экосистем. Люблю создавать темные неоновые темы с интерактивной физикой (Glassmorphism, HTML5 Canvas) и упругими микро-анимациями.",
                category: "Обо мне",
                createdAt: "2026-06-18T16:40:00.000Z",
                status: "active"
            },
            {
                id: "2",
                text: "Проект Florasphere: Умный цветочный горшок на ESP32 с OLED дисплеем SSD1306, который отображает пиксельные смайлики-эмоции в зависимости от влажности почвы.",
                category: "Проекты",
                createdAt: "2026-06-18T15:30:00.000Z",
                status: "growing"
            },
            {
                id: "3",
                text: "Шаблон оффлайн-синтезатора звуков на Web Audio API: class SoundSynth { static playClick() { ... } static playChime() { ... } } — инициализирует осцилляторы sine/triangle без внешних библиотек.",
                category: "Шаблоны",
                createdAt: "2026-06-17T09:15:00.000Z",
                status: "active"
            },
            {
                id: "4",
                text: "Результат компиляции и запуска песочницы P2P шеринга инструментов: Escrow транзакция Stripe Connect холдирует залог, ввод PIN-кода 4821 закрывает сделку. Ошибок в консоли нет, 60 FPS.",
                category: "Результаты",
                createdAt: "2026-06-16T18:40:00.000Z",
                status: "growing",
                codeTemplate: "pomodoro"
            }
        ];

        const builtinWidgets = {
            "pomodoro": `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body {
                            background: #0f172a;
                            color: #f8fafc;
                            font-family: system-ui, sans-serif;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            justify-content: center;
                            height: 100vh;
                            margin: 0;
                            transition: background 1.5s ease;
                        }
                        .timer-circle {
                            width: 220px;
                            height: 220px;
                            border-radius: 50%;
                            border: 8px solid rgba(16, 185, 129, 0.2);
                            border-top-color: #10b981;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            font-size: 3rem;
                            font-weight: bold;
                            margin-bottom: 2rem;
                            box-shadow: 0 0 30px rgba(16, 185, 129, 0.1);
                        }
                        .work-mode {
                            background: #0f172a;
                        }
                        .break-mode {
                            background: #1e1b4b;
                        }
                        .btn {
                            padding: 0.75rem 2rem;
                            background: #10b981;
                            border: none;
                            color: white;
                            font-weight: bold;
                            border-radius: 8px;
                            cursor: pointer;
                            transition: all 0.2s;
                        }
                        .btn:hover { transform: scale(1.05); }
                        .audio-status {
                            margin-top: 1rem;
                            font-size: 0.8rem;
                            color: #94a3b8;
                        }
                    </style>
                </head>
                <body class="work-mode">
                    <div id="status" style="font-size: 1.2rem; margin-bottom: 1rem; color: #10b981; font-weight:600;">Фокус</div>
                    <div class="timer-circle" id="timer">25:00</div>
                    <button class="btn" id="start-btn" onclick="toggleTimer()">Старт</button>
                    <div class="audio-status">🔊 Играет Lo-Fi эмбиент</div>
                    
                    <script>
                        let timerState = "stopped";
                        let mode = "work";
                        let timeLeft = 25 * 60;
                        let interval = null;
                        
                        function toggleTimer() {
                            const btn = document.getElementById("start-btn");
                            if (timerState === "stopped" || timerState === "paused") {
                                timerState = "running";
                                btn.innerText = "Пауза";
                                btn.style.background = "#e11d48";
                                interval = setInterval(tick, 1000);
                            } else {
                                timerState = "paused";
                                btn.innerText = "Старт";
                                btn.style.background = "#10b981";
                                clearInterval(interval);
                            }
                        }
                        
                        function tick() {
                            if (timeLeft > 0) {
                                timeLeft--;
                                updateDisplay();
                            } else {
                                switchMode();
                            }
                        }
                        
                        function updateDisplay() {
                            const minutes = Math.floor(timeLeft / 60);
                            const seconds = timeLeft % 60;
                            document.getElementById("timer").innerText = 
                                \`\${minutes.toString().padStart(2, '0')}:\${seconds.toString().padStart(2, '0')}\`;
                        }
                        
                        function switchMode() {
                            clearInterval(interval);
                            if (mode === "work") {
                                mode = "break";
                                timeLeft = 5 * 60;
                                document.body.className = "break-mode";
                                document.getElementById("status").innerText = "Отдых";
                                document.getElementById("status").style.color = "#8b5cf6";
                                document.getElementById("timer").style.borderColor = "rgba(139, 92, 246, 0.2)";
                                document.getElementById("timer").style.borderTopColor = "#8b5cf6";
                            } else {
                                mode = "work";
                                timeLeft = 25 * 60;
                                document.body.className = "work-mode";
                                document.getElementById("status").innerText = "Фокус";
                                document.getElementById("status").style.color = "#10b981";
                                document.getElementById("timer").style.borderColor = "rgba(16, 185, 129, 0.2)";
                                document.getElementById("timer").style.borderTopColor = "#10b981";
                            }
                            timerState = "stopped";
                            document.getElementById("start-btn").innerText = "Старт";
                            document.getElementById("start-btn").style.background = "#10b981";
                            updateDisplay();
                        }
                    <\/script>
                </body>
                </html>
            `,
            "stylist": `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>AI Try-On Stylist</title>
                    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;600&family=Outfit:wght@400;700&display=swap" rel="stylesheet">
                    <style>
                        body {
                            background: #0b0f19;
                            color: #f3f4f6;
                            font-family: 'Montserrat', sans-serif;
                            margin: 0;
                            padding: 1rem;
                            display: flex;
                            flex-direction: column;
                            height: 100vh;
                            box-sizing: border-box;
                            overflow: hidden;
                        }
                        .header {
                            text-align: center;
                            font-family: 'Outfit', sans-serif;
                            border-bottom: 1px solid rgba(212, 175, 55, 0.2);
                            padding-bottom: 0.5rem;
                            margin-bottom: 1rem;
                        }
                        .header h1 {
                            font-size: 1.25rem;
                            color: #D4AF37;
                            margin: 0;
                            text-transform: uppercase;
                            letter-spacing: 0.15em;
                        }
                        .main-layout {
                            display: flex;
                            flex: 1;
                            gap: 1rem;
                            overflow: hidden;
                        }
                        .panel {
                            background: rgba(17, 24, 39, 0.6);
                            border: 1px solid rgba(255, 255, 255, 0.08);
                            border-radius: 16px;
                            padding: 1.25rem;
                            display: flex;
                            flex-direction: column;
                            gap: 1rem;
                            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                        }
                        .settings-panel { width: 250px; }
                        .preview-panel {
                            flex: 1;
                            align-items: center;
                            justify-content: center;
                            position: relative;
                            background: radial-gradient(circle at center, #111827 0%, #030712 100%);
                        }
                        .wardrobe-panel { width: 220px; }
                        .slider-group {
                            display: flex;
                            flex-direction: column;
                            gap: 0.4rem;
                        }
                        .slider-group label {
                            font-size: 0.75rem;
                            color: #9ca3af;
                            display: flex;
                            justify-content: space-between;
                        }
                        .slider-group input {
                            accent-color: #D4AF37;
                            background: #1f2937;
                            border-radius: 4px;
                            height: 5px;
                            -webkit-appearance: none;
                        }
                        .slider-group input::-webkit-slider-thumb {
                            -webkit-appearance: none;
                            width: 14px;
                            height: 14px;
                            border-radius: 50%;
                            background: #D4AF37;
                            cursor: pointer;
                        }
                        .avatar-container {
                            width: 100%;
                            height: 100%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                        }
                        .body-svg {
                            height: 85%;
                            transition: all 0.3s ease;
                        }
                        .wardrobe-list {
                            display: flex;
                            flex-direction: column;
                            gap: 0.75rem;
                            overflow-y: auto;
                        }
                        .clothes-card {
                            background: rgba(255, 255, 255, 0.02);
                            border: 1px solid rgba(255, 255, 255, 0.08);
                            border-radius: 12px;
                            padding: 0.75rem;
                            cursor: grab;
                            transition: all 0.2s;
                            text-align: center;
                        }
                        .clothes-card:hover {
                            border-color: #D4AF37;
                            background: rgba(212, 175, 55, 0.05);
                            transform: scale(1.02);
                        }
                        .clothes-card.dragging {
                            opacity: 0.5;
                        }
                        .clothes-img-placeholder {
                            font-size: 2rem;
                            margin-bottom: 0.25rem;
                        }
                        .clothes-name {
                            font-size: 0.75rem;
                            font-weight: 600;
                        }
                        .clothes-style {
                            font-size: 0.65rem;
                            color: #9ca3af;
                        }
                        .scan-overlay {
                            position: absolute;
                            top: 0; left: 0; right: 0; bottom: 0;
                            background: rgba(0,0,0,0.75);
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            flex-direction: column;
                            gap: 1rem;
                            border-radius: 16px;
                            opacity: 0;
                            pointer-events: none;
                            transition: opacity 0.3s;
                        }
                        .scan-overlay.active {
                            opacity: 1;
                            pointer-events: auto;
                        }
                        .scan-line {
                            width: 80%;
                            height: 3px;
                            background: linear-gradient(90deg, transparent, #D4AF37, transparent);
                            position: absolute;
                            animation: scan 1.8s linear infinite;
                            box-shadow: 0 0 15px #D4AF37;
                        }
                        @keyframes scan {
                            0% { top: 10%; }
                            50% { top: 90%; }
                            100% { top: 10%; }
                        }
                        .status-toast {
                            position: absolute;
                            bottom: 20px;
                            background: rgba(0,0,0,0.85);
                            border: 1px solid #D4AF37;
                            color: #fff;
                            padding: 0.6rem 1.2rem;
                            border-radius: 8px;
                            font-size: 0.8rem;
                            display: none;
                            animation: fadeInUp 0.3s;
                            box-shadow: 0 5px 15px rgba(0,0,0,0.5);
                        }
                        @keyframes fadeInUp {
                            from { opacity: 0; transform: translateY(10px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>Vogue ИИ-Примерочная</h1>
                    </div>
                    <div class="main-layout">
                        <!-- Настройки фигуры -->
                        <div class="panel settings-panel">
                            <h3 style="font-family:'Outfit'; font-size:0.9rem; margin:0; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:0.5rem; color:#D4AF37; letter-spacing:0.05em;">ПРОПОРЦИИ ТЕЛА</h3>
                            <div class="slider-group">
                                <label>Рост (см) <span id="val-height">175</span></label>
                                <input type="range" id="fig-height" min="150" max="200" value="175" oninput="updateFigure()">
                            </div>
                            <div class="slider-group">
                                <label>Вес (кг) <span id="val-weight">65</span></label>
                                <input type="range" id="fig-weight" min="40" max="110" value="65" oninput="updateFigure()">
                            </div>
                            <div class="slider-group">
                                <label>Ширина плеч <span id="val-shoulders">100%</span></label>
                                <input type="range" id="fig-shoulders" min="70" max="130" value="100" oninput="updateFigure()">
                            </div>
                            <div class="slider-group">
                                <label>Ширина бедер <span id="val-hips">100%</span></label>
                                <input type="range" id="fig-hips" min="70" max="130" value="100" oninput="updateFigure()">
                            </div>
                            <div style="font-size: 0.7rem; color: #9ca3af; line-height: 1.4; border-top: 1px solid rgba(255,255,255,0.05); padding-top:0.5rem; margin-top:0.5rem;">
                                📏 Изменение ползунков пересчитывает масштаб силуэта SVG на основе антропометрических евклидовых расстояний.
                            </div>
                        </div>

                        <!-- Превью зоны с силуэтом -->
                        <div class="panel preview-panel" id="drop-zone">
                            <div class="avatar-container">
                                <svg class="body-svg" id="avatar-svg" viewBox="0 0 100 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <!-- Голова -->
                                    <circle cx="50" cy="22" r="10" fill="rgba(212, 175, 55, 0.12)" stroke="#D4AF37" stroke-width="1.5"/>
                                    <!-- Шея -->
                                    <path d="M47 32v6h6v-6" stroke="#D4AF37" stroke-width="1.5"/>
                                    <!-- Тело / Торс -->
                                    <path id="svg-torso" d="M35 44 L65 44 L58 120 L42 120 Z" fill="rgba(212, 175, 55, 0.08)" stroke="#D4AF37" stroke-width="1.5"/>
                                    <!-- Ноги -->
                                    <path id="svg-left-leg" d="M42 120 L38 210" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"/>
                                    <path id="svg-right-leg" d="M58 120 L62 210" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"/>
                                    <!-- Руки -->
                                    <path id="svg-left-arm" d="M35 44 L22 110" stroke="#D4AF37" stroke-width="1.5" stroke-linecap="round"/>
                                    <path id="svg-right-arm" d="M65 44 L78 110" stroke="#D4AF37" stroke-width="1.5" stroke-linecap="round"/>
                                    <!-- Одежда (Overlay) -->
                                    <path id="overlay-clothes" d="" fill="rgba(212, 175, 55, 0.45)" stroke="#D4AF37" stroke-width="1.5" style="display:none;"/>
                                </svg>
                            </div>
                            <div class="scan-overlay" id="scan-overlay">
                                <div class="scan-line"></div>
                                <div style="font-family:'Outfit'; color:#D4AF37; font-weight:700; font-size:1.1rem; letter-spacing:0.05em; z-index:2;">ИИ АНАЛИЗАТОР...</div>
                            </div>
                            <div class="status-toast" id="status-toast">Одежда подогнана под пропорции!</div>
                        </div>

                        <!-- Одежда -->
                        <div class="panel wardrobe-panel">
                            <h3 style="font-family:'Outfit'; font-size:0.9rem; margin:0; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:0.5rem; color:#D4AF37; letter-spacing:0.05em;">ОДЕЖДА</h3>
                            <div class="wardrobe-list">
                                <div class="clothes-card" draggable="true" data-type="hoodie" ondragstart="drag(event)">
                                    <div class="clothes-img-placeholder">🧥</div>
                                    <div class="clothes-name">Анорак Techwear</div>
                                    <div class="clothes-style">Спортивный / Зеленый</div>
                                </div>
                                <div class="clothes-card" draggable="true" data-type="coat" ondragstart="drag(event)">
                                    <div class="clothes-img-placeholder">🧥</div>
                                    <div class="clothes-name">Тренчкот Vogue</div>
                                    <div class="clothes-style">Классика / Золотистый</div>
                                </div>
                                <div class="clothes-card" draggable="true" data-type="tshirt" ondragstart="drag(event)">
                                    <div class="clothes-img-placeholder">👕</div>
                                    <div class="clothes-name">Блейзер Премиум</div>
                                    <div class="clothes-style">Официальный / Фиолет</div>
                                </div>
                            </div>
                            <div style="font-size: 0.65rem; color: #9ca3af; text-align: center; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 0.5rem; margin-top:0.5rem;">
                                👆 Перетащите вещь на манекен для примерки VTON.
                            </div>
                        </div>
                    </div>

                    <script>
                        function updateFigure() {
                            const h = document.getElementById('fig-height').value;
                            const w = document.getElementById('fig-weight').value;
                            const s = document.getElementById('fig-shoulders').value;
                            const hip = document.getElementById('fig-hips').value;

                            document.getElementById('val-height').innerText = h;
                            document.getElementById('val-weight').innerText = w;
                            document.getElementById('val-shoulders').innerText = s + '%';
                            document.getElementById('val-hips').innerText = hip + '%';

                            const scaleX = s / 100;
                            const scaleY = h / 175;
                            const scaleHips = hip / 100;

                            const torso = document.getElementById('svg-torso');
                            const leftLeg = document.getElementById('svg-left-leg');
                            const rightLeg = document.getElementById('svg-right-leg');
                            const leftArm = document.getElementById('svg-left-arm');
                            const rightArm = document.getElementById('svg-right-arm');

                            const shOffset = 15 * scaleX;
                            const hipOffset = 8 * scaleHips;
                            torso.setAttribute('d', "M" + (50 - shOffset) + " 44 L" + (50 + shOffset) + " 44 L" + (50 + hipOffset) + " 120 L" + (50 - hipOffset) + " 120 Z");
                            leftLeg.setAttribute('d', "M" + (50 - hipOffset) + " 120 L" + (50 - hipOffset - 4) + " " + (120 + 90 * scaleY));
                            rightLeg.setAttribute('d', "M" + (50 + hipOffset) + " 120 L" + (50 + hipOffset + 4) + " " + (120 + 90 * scaleY));

                            leftArm.setAttribute('d', "M" + (50 - shOffset) + " 44 L" + (50 - shOffset - 12) + " 110");
                            rightArm.setAttribute('d', "M" + (50 + shOffset) + " 44 L" + (50 + shOffset + 12) + " 110");
                        }

                        const dropZone = document.getElementById('drop-zone');
                        dropZone.addEventListener('dragover', (e) => e.preventDefault());
                        dropZone.addEventListener('drop', handleDrop);

                        function drag(ev) {
                            ev.dataTransfer.setData("text", ev.target.getAttribute('data-type'));
                        }

                        function handleDrop(ev) {
                            ev.preventDefault();
                            const type = ev.dataTransfer.getData("text");
                            if (!type) return;

                            const overlay = document.getElementById('scan-overlay');
                            overlay.classList.add('active');

                            setTimeout(() => {
                                overlay.classList.remove('active');
                                fitClothes(type);
                                showToast();
                            }, 1500);
                        }

                        function fitClothes(type) {
                            const clPath = document.getElementById('overlay-clothes');
                            const torso = document.getElementById('svg-torso');
                            const d = torso.getAttribute('d');
                            
                            clPath.setAttribute('d', d);
                            clPath.style.display = "block";

                            if (type === 'hoodie') clPath.setAttribute('fill', 'rgba(16, 185, 129, 0.4)');
                            if (type === 'coat') clPath.setAttribute('fill', 'rgba(212, 175, 55, 0.4)');
                            if (type === 'tshirt') clPath.setAttribute('fill', 'rgba(139, 92, 246, 0.4)');
                        }

                        function showToast() {
                            const toast = document.getElementById('status-toast');
                            toast.style.display = "block";
                            setTimeout(() => toast.style.display = "none", 3000);
                        }

                        updateFigure();
                    </script>
                </body>
                </html>
            `,
            "sharing": `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Neighbor P2P Sharing</title>
                    <style>
                        body {
                            background: #0f172a;
                            color: #f8fafc;
                            font-family: system-ui, -apple-system, sans-serif;
                            margin: 0;
                            display: flex;
                            height: 100vh;
                            overflow: hidden;
                        }
                        .map-container {
                            flex: 1;
                            position: relative;
                            background: #0b0f19;
                        }
                        canvas {
                            width: 100%;
                            height: 100%;
                            display: block;
                        }
                        .sidebar {
                            width: 250px;
                            background: #1e293b;
                            border-left: 1px solid rgba(255,255,255,0.08);
                            padding: 1rem;
                            display: flex;
                            flex-direction: column;
                            gap: 1rem;
                            box-shadow: -5px 0 25px rgba(0,0,0,0.3);
                            overflow-y: auto;
                        }
                        .tool-card {
                            background: rgba(255,255,255,0.02);
                            border: 1px solid rgba(255,255,255,0.08);
                            border-radius: 12px;
                            padding: 0.75rem;
                            display: none;
                        }
                        .btn {
                            width: 100%;
                            padding: 0.6rem;
                            border: none;
                            border-radius: 8px;
                            font-weight: bold;
                            cursor: pointer;
                            transition: transform 0.2s;
                        }
                        .btn-orange {
                            background: #FF7F11;
                            color: white;
                        }
                        .btn-orange:hover { transform: scale(1.02); }
                        .btn-green {
                            background: #2EC4B6;
                            color: white;
                        }
                        
                        /* Escrow Modal */
                        .modal {
                            position: absolute;
                            top: 0; left: 0; right: 0; bottom: 0;
                            background: rgba(0,0,0,0.8);
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            opacity: 0;
                            pointer-events: none;
                            transition: opacity 0.3s;
                            z-index: 100;
                        }
                        .modal.active {
                            opacity: 1;
                            pointer-events: auto;
                        }
                        .modal-content {
                            background: #1e293b;
                            border: 1px solid rgba(255,255,255,0.1);
                            border-radius: 16px;
                            padding: 1.5rem;
                            max-width: 320px;
                            width: 90%;
                            text-align: center;
                        }
                        .pin-input {
                            width: 40px;
                            height: 40px;
                            font-size: 1.5rem;
                            text-align: center;
                            margin: 0 5px;
                            background: #0f172a;
                            border: 1px solid rgba(255,255,255,0.2);
                            border-radius: 8px;
                            color: white;
                        }
                    </style>
                </head>
                <body>
                    <div class="map-container">
                        <canvas id="mapCanvas"></canvas>
                        
                        <!-- Escrow Modal -->
                        <div class="modal" id="escrow-modal">
                            <div class="modal-content" id="modal-content-step1">
                                <h3 style="color:#FF7F11; margin-top:0;">💳 Stripe Connect Escrow</h3>
                                <p style="font-size:0.85rem; line-height:1.4; color:#cbd5e1;">
                                    Будет временно заморожено на карте:<br>
                                    <strong style="font-size:1.1rem; color:white;">Аренда: 350₽ + Залог: 2000₽</strong>
                                </p>
                                <p style="font-size:0.7rem; color:#94a3b8;">Залог автоматически вернется после подтверждения возврата инструмента.</p>
                                <button class="btn btn-orange" onclick="processPayment()">Авторизовать холдирование</button>
                            </div>
                            
                            <div class="modal-content" id="modal-content-step2" style="display:none;">
                                <h3 style="color:#2EC4B6; margin-top:0;">🔒 Залог Заморожен</h3>
                                <p style="font-size:0.85rem; line-height:1.4; color:#cbd5e1;">
                                    Встретьтесь с соседом <strong>Михаилом</strong>.<br>
                                    Заберите перфоратор и введите 4-значный PIN-код соседа для разблокировки сделки:
                                </p>
                                <div style="margin: 1rem 0;">
                                    <input type="text" maxlength="1" class="pin-input" id="p1" oninput="moveFocus(this, 'p2')">
                                    <input type="text" maxlength="1" class="pin-input" id="p2" oninput="moveFocus(this, 'p3')">
                                    <input type="text" maxlength="1" class="pin-input" id="p3" oninput="moveFocus(this, 'p4')">
                                    <input type="text" maxlength="1" class="pin-input" id="p4" oninput="checkPin()">
                                </div>
                                <p style="font-size:0.75rem; color:#FF7F11; cursor:pointer;" onclick="fillPin()">Подсмотреть PIN соседа: <strong>4821</strong></p>
                            </div>

                            <div class="modal-content" id="modal-content-step3" style="display:none;">
                                <h3 style="color:#10b981; margin-top:0;">🎉 Сделка Подтверждена</h3>
                                <p style="font-size:0.85rem; line-height:1.4; color:#cbd5e1; margin-bottom:1.5rem;">
                                    Аренда успешно началась! Перфоратор передан вам.<br>
                                    После окончания работы верните инструмент и залог вернется вам на баланс.
                                </p>
                                <button class="btn btn-green" onclick="closeModal()">Закрыть</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="sidebar">
                        <h3 style="margin:0; font-size:1rem; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:0.5rem; color:#FF7F11;">ИНСТРУМЕНТЫ РЯДОМ</h3>
                        <p style="font-size:0.75rem; color:#94a3b8; line-height:1.3;">Кликните на метку инструмента на карте соседа, чтобы открыть детали.</p>
                        
                        <div class="tool-card" id="detail-card">
                            <div style="font-size:2rem; text-align:center; margin-bottom:0.5rem;" id="tool-icon">🛠️</div>
                            <h4 id="tool-title" style="margin:0; font-size:0.9rem; text-align:center;">Перфоратор Makita</h4>
                            <div style="font-size:0.75rem; text-align:center; color:#2EC4B6; margin:0.25rem 0;" id="tool-owner">⭐ 4.9 (Михаил, под. 2)</div>
                            <div style="font-size:1rem; font-weight:bold; text-align:center; margin-bottom:0.75rem;" id="tool-price">350 ₽/день</div>
                            <button class="btn btn-orange" onclick="openEscrow()">Забронировать</button>
                        </div>
                    </div>

                    <script>
                        const canvas = document.getElementById('mapCanvas');
                        const ctx = canvas.getContext('2d');
                        let selectedTool = null;
                        
                        const tools = [
                            { id: 1, x: 280, y: 150, title: "Перфоратор Bosch", icon: "🔌", price: 350, rating: "⭐ 4.9 (Михаил, под. 2)" },
                            { id: 2, x: 120, y: 220, title: "Алюминиевая стремянка", icon: "🪜", price: 150, rating: "⭐ 4.7 (Анна, под. 4)" },
                            { id: 3, x: 200, y: 90, title: "Лазерный уровень Makita", icon: "📏", price: 250, rating: "⭐ 5.0 (Сергей, под. 1)" }
                        ];

                        function initMap() {
                            const rect = canvas.parentElement.getBoundingClientRect();
                            canvas.width = rect.width;
                            canvas.height = rect.height;
                            drawMap();
                        }

                        function drawMap() {
                            ctx.clearRect(0,0,canvas.width,canvas.height);
                            
                            // Рисуем стилизованную сетку дорог
                            ctx.strokeStyle = "rgba(255,255,255,0.02)";
                            ctx.lineWidth = 1;
                            const size = 30;
                            for(let x=0; x<canvas.width; x+=size) {
                                ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,canvas.height); ctx.stroke();
                            }
                            for(let y=0; y<canvas.height; y+=size) {
                                ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); ctx.stroke();
                            }

                            // Дороги
                            ctx.strokeStyle = "rgba(255,255,255,0.06)";
                            ctx.lineWidth = 15;
                            ctx.beginPath();
                            ctx.moveTo(0, canvas.height/2); ctx.lineTo(canvas.width, canvas.height/2);
                            ctx.moveTo(canvas.width/2, 0); ctx.lineTo(canvas.width/2, canvas.height);
                            ctx.stroke();

                            // Дома
                            ctx.fillStyle = "rgba(255,255,255,0.03)";
                            ctx.fillRect(40, 40, 80, 80);
                            ctx.fillRect(240, 40, 80, 80);
                            ctx.fillRect(40, 220, 80, 80);
                            ctx.fillRect(240, 220, 80, 80);

                            // Собственная геопозиция (смещенный синий радар)
                            ctx.fillStyle = "rgba(59, 130, 246, 0.15)";
                            ctx.beginPath(); ctx.arc(180, 170, 30, 0, Math.PI*2); ctx.fill();
                            ctx.fillStyle = "#3b82f6";
                            ctx.beginPath(); ctx.arc(180, 170, 6, 0, Math.PI*2); ctx.fill();

                            // Рисуем пины инструментов со случайным смещением (для гео-анонимности)
                            tools.forEach(t => {
                                ctx.fillStyle = "rgba(255, 127, 17, 0.15)";
                                ctx.beginPath(); ctx.arc(t.x, t.y, 18, 0, Math.PI*2); ctx.fill();
                                
                                ctx.fillStyle = "#FF7F11";
                                ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI*2); ctx.fill();
                                
                                ctx.fillStyle = "white";
                                ctx.font = "12px sans-serif";
                                ctx.fillText(t.icon, t.x - 7, t.y + 4);
                            });
                        }

                        canvas.addEventListener('click', (e) => {
                            const rect = canvas.getBoundingClientRect();
                            const mx = e.clientX - rect.left;
                            const my = e.clientY - rect.top;

                            let clicked = null;
                            tools.forEach(t => {
                                const dist = Math.sqrt((mx-t.x)**2 + (my-t.y)**2);
                                if(dist < 20) clicked = t;
                            });

                            if(clicked) {
                                selectedTool = clicked;
                                document.getElementById('tool-title').innerText = clicked.title;
                                document.getElementById('tool-icon').innerText = clicked.icon;
                                document.getElementById('tool-owner').innerText = clicked.rating;
                                document.getElementById('tool-price').innerText = clicked.price + " ₽/день";
                                document.getElementById('detail-card').style.display = "block";
                            }
                        });

                        // Stripe Connect simulation
                        function openEscrow() {
                            document.getElementById('modal-content-step1').style.display = "block";
                            document.getElementById('modal-content-step2').style.display = "none";
                            document.getElementById('modal-content-step3').style.display = "none";
                            document.getElementById('escrow-modal').classList.add('active');
                        }

                        function processPayment() {
                            document.getElementById('modal-content-step1').style.display = "none";
                            document.getElementById('modal-content-step2').style.display = "block";
                        }

                        function moveFocus(current, nextId) {
                            if(current.value.length === 1) {
                                document.getElementById(nextId).focus();
                            }
                        }

                        function fillPin() {
                            document.getElementById('p1').value = "4";
                            document.getElementById('p2').value = "8";
                            document.getElementById('p3').value = "2";
                            document.getElementById('p4').value = "1";
                            checkPin();
                        }

                        function checkPin() {
                            const p1 = document.getElementById('p1').value;
                            const p2 = document.getElementById('p2').value;
                            const p3 = document.getElementById('p3').value;
                            const p4 = document.getElementById('p4').value;
                            
                            if (p1 === '4' && p2 === '8' && p3 === '2' && p4 === '1') {
                                document.getElementById('modal-content-step2').style.display = "none";
                                document.getElementById('modal-content-step3').style.display = "block";
                            }
                        }

                        function closeModal() {
                            document.getElementById('escrow-modal').classList.remove('active');
                            if (selectedTool) {
                                // Меняем иконку инструмента, показывая, что он арендован
                                selectedTool.icon = "🔒";
                                drawMap();
                            }
                        }

                        window.onload = initMap;
                    </script>
                </body>
                </html>
            `,
            "mom-tracker": `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>AI Expense Tracker - Mom Voice</title>
                    <style>
                        body {
                            background: #FFFDF6;
                            color: #2b2b2b;
                            font-family: system-ui, -apple-system, sans-serif;
                            margin: 0;
                            display: flex;
                            flex-direction: column;
                            height: 100vh;
                        }
                        .header {
                            background: #606C38;
                            color: #f8fafc;
                            padding: 0.75rem 1rem;
                            display: flex;
                            align-items: center;
                            gap: 0.75rem;
                            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
                        }
                        .avatar {
                            width: 36px;
                            height: 36px;
                            border-radius: 50%;
                            background: #DDA15E;
                            font-size: 1.5rem;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                        }
                        .chat-area {
                            flex: 1;
                            overflow-y: auto;
                            padding: 1rem;
                            display: flex;
                            flex-direction: column;
                            gap: 0.75rem;
                        }
                        .msg {
                            max-width: 80%;
                            padding: 0.75rem 1rem;
                            border-radius: 12px;
                            font-size: 0.9rem;
                            line-height: 1.4;
                        }
                        .msg-mom {
                            background: #f1f5f9;
                            border-left: 4px solid #606C38;
                            align-self: flex-start;
                        }
                        .msg-user {
                            background: #FEFAE0;
                            border-right: 4px solid #BC6C25;
                            align-self: flex-end;
                        }
                        .controls {
                            border-top: 1px solid rgba(0,0,0,0.08);
                            padding: 1rem;
                            background: #fefefe;
                            display: flex;
                            flex-direction: column;
                            gap: 0.75rem;
                        }
                        .receipts-row {
                            display: flex;
                            gap: 0.5rem;
                            overflow-x: auto;
                            padding-bottom: 0.25rem;
                        }
                        .receipt-pill {
                            background: #f1f5f9;
                            border: 1px solid rgba(0,0,0,0.08);
                            border-radius: 20px;
                            padding: 0.4rem 0.8rem;
                            font-size: 0.75rem;
                            cursor: pointer;
                            white-space: nowrap;
                            transition: all 0.2s;
                        }
                        .receipt-pill:hover {
                            border-color: #606C38;
                            background: #FEFAE0;
                        }
                        
                        /* Voice player style */
                        .audio-player-btn {
                            display: inline-flex;
                            align-items: center;
                            gap: 0.5rem;
                            background: #606C38;
                            color: white;
                            border: none;
                            padding: 4px 10px;
                            border-radius: 15px;
                            font-size: 0.7rem;
                            cursor: pointer;
                            margin-top: 0.5rem;
                        }
                        .typing-loader {
                            display: flex;
                            gap: 4px;
                            padding: 0.5rem;
                        }
                        .dot {
                            width: 6px;
                            height: 6px;
                            background: #606C38;
                            border-radius: 50%;
                            animation: bounce 1.4s infinite ease-in-out both;
                        }
                        .dot:nth-child(1) { animation-delay: -0.32s; }
                        .dot:nth-child(2) { animation-delay: -0.16s; }
                        @keyframes bounce {
                            0%, 80%, 100% { transform: scale(0); }
                            40% { transform: scale(1.0); }
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <div class="avatar">👵</div>
                        <div>
                            <div style="font-weight:bold; font-size:0.9rem;">Мама 💖</div>
                            <div style="font-size:0.7rem; opacity:0.8;">В сети</div>
                        </div>
                    </div>
                    
                    <div class="chat-area" id="chatArea">
                        <div class="msg msg-mom">
                            Привет! Прислала бы чек какой, посмотрим на что ты деньги спускаешь. Надеюсь, не на глупости?
                        </div>
                    </div>
                    
                    <div class="controls">
                        <div style="font-size:0.75rem; font-weight:600; color:#606C38;">ВЫБЕРИТЕ ЧЕК ДЛЯ ОТПРАВКИ:</div>
                        <div class="receipts-row">
                            <div class="receipt-pill" onclick="sendReceipt(1)">☕ Кофейня (650 ₽)</div>
                            <div class="receipt-pill" onclick="sendReceipt(2)">🥚 Пятёрочка (1200 ₽)</div>
                            <div class="receipt-pill" onclick="sendReceipt(3)">🎮 Xbox Series X (49 000 ₽)</div>
                        </div>
                        <div style="font-size:0.65rem; color:#BC6C25; text-align:center;">
                            🔊 Для голосовых реплик используется встроенный Web Speech API (работает в браузере).
                        </div>
                    </div>

                    <script>
                        const chatArea = document.getElementById('chatArea');
                        
                        const replies = {
                            1: "650 рублей за кофе?! У тебя что, дома растворимый кончился? Или ты миллионершей за ночь стала? Воду из-под крана попей!",
                            2: "О, продукты купила. Молодец, хоть суп сваришь нормальный, а не сухомятку свою есть будешь! Гречки еще возьми.",
                            3: "Сорок девять ТЫСЯЧ на игрушку?! Совсем с ума сошла! Взрослая деваха, а в голове только стрелялки! А жить на что будешь? Квартиру за эти игры платить будешь?!"
                        };

                        const checkTexts = {
                            1: "🧾 Чек: Кофейня (Раф банановый + круассан) — 650 ₽",
                            2: "🧾 Чек: Пятёрочка (Яйца, творог, курица, гречка) — 1200 ₽",
                            3: "🧾 Чек: Электроника (Игровая консоль Xbox) — 49 000 ₽"
                        };

                        function sendReceipt(id) {
                            // Отправка чека пользователем
                            appendMessage(checkTexts[id], 'user');
                            
                            // Анимация печатания мамы
                            const loader = showTypingLoader();
                            
                            setTimeout(() => {
                                loader.remove();
                                const replyText = replies[id];
                                appendMessage(replyText, 'mom', true);
                                speakVoice(replyText);
                            }, 1500);
                        }

                        function appendMessage(text, sender, withAudioBtn = false) {
                            const msg = document.createElement('div');
                            msg.className = \`msg msg-\${sender}\`;
                            msg.innerText = text;
                            
                            if(withAudioBtn) {
                                const btn = document.createElement('button');
                                btn.className = 'audio-player-btn';
                                btn.innerHTML = '🔊 Озвучить голосом мамы';
                                btn.onclick = () => speakVoice(text);
                                msg.appendChild(btn);
                            }
                            
                            chatArea.appendChild(msg);
                            chatArea.scrollTop = chatArea.scrollHeight;
                        }

                        function showTypingLoader() {
                            const loader = document.createElement('div');
                            loader.className = 'msg msg-mom typing-loader';
                            loader.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
                            chatArea.appendChild(loader);
                            chatArea.scrollTop = chatArea.scrollHeight;
                            return loader;
                        }

                        function speakVoice(text) {
                            // Проверяем Web Speech API
                            if ('speechSynthesis' in window) {
                                // Отменяем текущее воспроизведение
                                window.speechSynthesis.cancel();
                                
                                const utterance = new SpeechSynthesisUtterance(text);
                                utterance.lang = 'ru-RU';
                                
                                // Ищем русский женский голос
                                const voices = window.speechSynthesis.getVoices();
                                const ruVoice = voices.find(v => 
                                    v.lang.startsWith('ru') && 
                                    (v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('microsoft'))
                                );
                                
                                if (ruVoice) {
                                    utterance.voice = ruVoice;
                                }
                                
                                utterance.pitch = 1.0;
                                utterance.rate = 0.95; // чуть медленнее
                                window.speechSynthesis.speak(utterance);
                            }
                        }

                        // Предварительная загрузка голосов (для некоторых браузеров)
                    </script>
                </body>
                </html>
            `
        };