// Логика Коллайдера и скрещивания мыслей

        // КОЛЛАЙДЕР СЛИЯНИЯ
        function toggleColliderSelection(checkbox) {
            try { SoundSynth.playClick(); } catch(e) {}
            const id = checkbox.dataset.id;
            if (checkbox.checked) {
                if (selectedColliderIds.length >= 2) {
                    // Отменяем выделение первого элемента
                    const prevId = selectedColliderIds.shift();
                    const prevCheckbox = document.querySelector(`input[data-id="${prevId}"]`);
                    if (prevCheckbox) prevCheckbox.checked = false;
                }
                selectedColliderIds.push(id);
            } else {
                selectedColliderIds = selectedColliderIds.filter(cid => cid !== id);
            }
            updateColliderPanel();
        }

        function updateColliderPanel() {
            const container = document.getElementById('collider-elements');
            const btn = document.getElementById('collide-btn');
            
            if (selectedColliderIds.length === 0) {
                container.innerHTML = `<div class="collider-placeholder">Выделите чекбоксы у двух мыслей на вкладке «Архив»</div>`;
                btn.disabled = true;
                return;
            }

            container.innerHTML = "";
            selectedColliderIds.forEach(id => {
                const idea = ideas.find(i => i.id === id);
                if (idea) {
                    const bubble = document.createElement('div');
                    bubble.className = "collider-bubble";
                    bubble.innerHTML = `
                        <div class="collider-bubble-cat">${idea.category}</div>
                        <div class="collider-bubble-text">${escapeHTML(idea.text.substring(0, 80))}${idea.text.length > 80 ? '...' : ''}</div>
                        <button class="remove-bubble-btn" onclick="removeColliderElement('${idea.id}')">✕</button>
                    `;
                    container.appendChild(bubble);
                }
            });

            btn.disabled = selectedColliderIds.length !== 2;
        }

        function removeColliderElement(id) {
            selectedColliderIds = selectedColliderIds.filter(cid => cid !== id);
            const checkbox = document.querySelector(`input[data-id="${id}"]`);
            if (checkbox) checkbox.checked = false;
            updateColliderPanel();
        }

        async function runCollision() {
            if (selectedColliderIds.length !== 2) return;
            
            const idea1 = ideas.find(i => i.id === selectedColliderIds[0]);
            const idea2 = ideas.find(i => i.id === selectedColliderIds[1]);
            
            const anim = document.getElementById('collider-animation');
            const empty = document.getElementById('collider-empty-result');
            const resultBox = document.getElementById('collider-result-content');
            
            empty.style.display = "none";
            resultBox.style.display = "none";
            anim.style.display = "flex";
            
            // Анимация слияния
            const orbs = anim.querySelectorAll('.pulse-orb');
            orbs[0].classList.add('colliding');
            orbs[1].classList.add('colliding');
            
            const glow = anim.querySelector('.result-glow');
            glow.style.display = "block";

            // Генерация идеи (локально или через ИИ)
            let resultTitle = "";
            let resultText = "";

            if (geminiApiKey) {
                try {
                    const prompt = `У меня есть две мысли:\n1. (${idea1.category}): "${idea1.text}"\n2. (${idea2.category}): "${idea2.text}"\n\nПридумай из них ОДИН креативный гибридный концепт/проект. Напиши броское НАЗВАНИЕ и краткое описание СУТИ концепта на русском языке. Ответ выдай в формате:\nНазвание: [название]\nСуть: [краткое описание]`;
                    const responseText = await callGeminiAPI(prompt);
                    
                    const titleMatch = responseText.match(/Название:\s*(.*)/i);
                    const descMatch = responseText.match(/Суть:\s*([\s\S]*)/i);
                    
                    resultTitle = titleMatch ? titleMatch[1].trim() : "Новое озарение";
                    resultText = descMatch ? descMatch[1].trim() : responseText;
                } catch(e) {
                    console.error(e);
                    // Fallback при ошибке API — локальная генерация
                    const local = generateLocalSynthesis(idea1, idea2);
                    resultTitle = local.title;
                    resultText = local.text;
                }
            } else {
                // Симуляция слияния локально
                await new Promise(r => setTimeout(r, 1500));
                
                // Проверяем особые сочетания для дефолтных
                if ((idea1.id === "2" && idea2.id === "4") || (idea1.id === "4" && idea2.id === "2")) {
                    resultTitle = "«Убежище Фокуса» (Focus Treehouse)";
                    resultText = "Ло-Fi таймер, интерфейс которого оформлен как уютный интерактивный шалаш. Во время рабочего интервала на ветках появляются зеленые листья, а при отвлечении на другие вкладки — идет дождь, стимулируя сохранять концентрацию.";
                } else if ((idea1.id === "1" && idea2.id === "3") || (idea1.id === "3" && idea2.id === "1")) {
                    resultTitle = "«Сад Завершенных Гештальтов»";
                    resultText = "Визуальный плагин для таск-менеджеров. Закрытые задачи и перенесенные мысли материализуются в виде ярких неоновых плодов, которые можно собирать в личный цифровой гербарий, создавая сильное чувство облегчения.";
                } else {
                    resultTitle = `Синтез: ${idea1.category} + ${idea2.category}`;
                    resultText = `Гибридный концепт, объединяющий философию первой мысли ("${idea1.text.substring(0, 40)}...") и практический контекст второй ("${idea2.text.substring(0, 40)}..."). Это решение устраняет противоречия между ними, создавая новую форму рефлексии.`;
                }
            }

            // Рендер результатов после анимации
            setTimeout(() => {
                anim.style.display = "none";
                orbs[0].classList.remove('colliding');
                orbs[1].classList.remove('colliding');
                glow.style.display = "none";
                
                document.getElementById('result-title').innerText = resultTitle;
                document.getElementById('result-desc').innerText = resultText;
                
                // Рендерим Bento Grid для специалистов
                const bentoGrid = document.getElementById('collider-bento-grid');
                if (bentoGrid) {
                    bentoGrid.innerHTML = "";
                    const roles = ['designer', 'programmer', 'pm', 'marketer', 'analyst', 'lawyer'];
                    roles.forEach((role, idx) => {
                        const specText = getMockSpec(role, resultTitle);
                        const card = document.createElement('div');
                        
                        // Определяем размеры Bento-блоков (2x1, 1x1 и т.д.)
                        // Например: дизайнер и PM занимают по 2 колонки, остальные по 1
                        let colSpan = '1';
                        if (role === 'designer' || role === 'pm') colSpan = '2';
                        
                        card.className = `bento-card bento-span-${colSpan}`;
                        
                        let emoji = '🎨';
                        let roleTitle = 'Дизайнер';
                        let borderGlow = 'rgba(139, 92, 246, 0.25)';
                        if (role === 'programmer') { emoji = '💻'; roleTitle = 'Программист'; borderGlow = 'rgba(59, 130, 246, 0.25)'; }
                        else if (role === 'pm') { emoji = '📋'; roleTitle = 'Проджект-менеджер'; borderGlow = 'rgba(16, 185, 129, 0.25)'; }
                        else if (role === 'marketer') { emoji = '📢'; roleTitle = 'Маркетолог'; borderGlow = 'rgba(245, 158, 11, 0.25)'; }
                        else if (role === 'analyst') { emoji = '📊'; roleTitle = 'Бизнес-аналитик'; borderGlow = 'rgba(236, 72, 153, 0.25)'; }
                        else if (role === 'lawyer') { emoji = '⚖️'; roleTitle = 'Юрист'; borderGlow = 'rgba(239, 68, 68, 0.25)'; }

                        card.style.borderColor = borderGlow;
                        card.innerHTML = `
                            <div class="bento-header" style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                                <span style="font-size: 1.25rem;">${emoji}</span>
                                <strong style="font-size: 0.85rem; color: var(--text-main); font-weight: 600;">${roleTitle}</strong>
                            </div>
                            <div style="font-size: 0.8rem; line-height: 1.4; color: var(--text-muted); white-space: pre-wrap;">${specText.split('\n').slice(1).join('\n')}</div>
                        `;
                        bentoGrid.appendChild(card);
                    });
                }
                
                resultBox.style.display = "block";
                setTimeout(() => resultBox.classList.add('show'), 50);
            }, 1500);
        }
        function getMockSpec(role, resultTitle) {
            if (role === 'designer') {
                return `🎨 Дизайнер:\nДля проекта "${resultTitle}" создаем интерфейс на стыке Bento Grid и Glassmorphism. Цветовая палитра: глубокий обсидиановый фон (#0b0f19) с яркими неоновыми акцентами для ключевых элементов и плавной микро-анимацией (300ms). Шрифты: Outfit для заголовков, Inter для текста.`;
            } else if (role === 'programmer') {
                return `💻 Программист:\nРеализуем на React/Vite + Tailwind CSS для фронтенда и Node.js/FastAPI для бэкенда. База данных SQLite/PostgreSQL. Обязательна поддержка автономной работы (Offline-first) и локального кэширования через Service Worker.`;
            } else if (role === 'pm') {
                return `📋 Проджект-менеджер:\nПлан MVP на 3 недели:\n- Неделя 1: Разработка базы данных и адаптивной верстки интерфейса.\n- Неделя 2: Реализация логики взаимодействия и интеграции ИИ.\n- Неделя 3: Тестирование багов, оптимизация скорости загрузки и релиз первой версии.`;
            } else if (role === 'marketer') {
                return `📢 Маркетолог:\nКаналы привлечения: 1. Вирусные видео в TikTok/YouTube Shorts. 2. Публикация кейса на VC.ru/Habr. 3. Партизанский маркетинг в Telegram-каналах. Дополнительно внедрим реферальную систему с бонусами за приглашения.`;
            } else if (role === 'analyst') {
                return `📊 Бизнес-аналитик:\nМонетизация: подписочная модель (Freemium) за $4.99/месяц для доступа к расширенным отчетам и командной работе. Окупаемость достигается при привлечении 150 платящих пользователей на раннем этапе.`;
            } else if (role === 'lawyer') {
                return `⚖️ Юрист:\nЮридическая чистота: составить Пользовательское соглашение и Политику обработки персональных данных согласно ФЗ-152/GDPR. Проверить коммерческие лицензии на все сторонние библиотеки и медиа-ресурсы.`;
            }
            return "";
        }

        // Локальная генерация синтеза (фолбэк, когда ИИ недоступен)
        function generateLocalSynthesis(idea1, idea2) {
            return {
                title: `Синтез: ${idea1.category} + ${idea2.category}`,
                text: `Гибридный концепт, объединяющий философию первой мысли ("${idea1.text.substring(0, 40)}...") и практический контекст второй ("${idea2.text.substring(0, 40)}..."). Это решение устраняет противоречия между ними, создавая новую форму рефлексии.`
            };
        }

        // Вспомогательная функция сохранения в локальное хранилище