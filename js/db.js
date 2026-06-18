// ДАННЫЕ И СОСТОЯНИЕ
        let dirHandle = null;
        let jsonFileHandle = null;
        let mdFileHandle = null;
        let ideas = [];
        let selectedCategoryVal = "Проекты";
        let currentFilterCategory = "Все";
        let selectedColliderIds = [];
        let geminiApiKey = "";
        let referencesContext = "";
        
        // Глобальный репозиторий (Мастерская Мира)

// Вспомогательные функции DB
        function closeWelcomeModal() {
            document.getElementById('welcome-modal').classList.remove('active');
        }

        // ПОДКЛЮЧЕНИЕ ПАПКИ ЧЕРЕЗ FILE SYSTEM ACCESS API
        async function initFolderConnection() {
            closeWelcomeModal();
            await connectFolder();
        }

        async function connectFolder() {
            try {
                dirHandle = await window.showDirectoryPicker();
                
                // Проверяем/запрашиваем права
                const options = { mode: 'readwrite' };
                if ((await dirHandle.queryPermission(options)) !== 'granted') {
                    if ((await dirHandle.requestPermission(options)) !== 'granted') {
                        alert("Не удалось получить доступ на запись.");
                        return;
                    }
                }

                // Открываем или создаем файлы
                jsonFileHandle = await dirHandle.getFileHandle('library.json', { create: true });
                mdFileHandle = await dirHandle.getFileHandle('library.md', { create: true });

                // Читаем существующий JSON
                const file = await jsonFileHandle.getFile();
                const text = await file.text();
                
                if (text.trim() !== '') {
                    try {
                        ideas = JSON.parse(text);
                    } catch(e) {
                        console.warn("Файл library.json пуст или поврежден, используем LocalStorage", e);
                    }
                } else {
                    // Если файл пуст, записываем туда текущие дефолтные идеи
                    await saveToFilesystem();
                }

                // Загружаем файлы из references/
                try {
                    const refDirHandle = await dirHandle.getDirectoryHandle('references', { create: false });
                    referencesContext = "";
                    for await (const entry of refDirHandle.values()) {
                        if (entry.kind === 'file') {
                            const refFile = await entry.getFile();
                            const refText = await refFile.text();
                            referencesContext += `\n--- Справочный файл: ${entry.name} ---\n${refText}\n`;
                        }
                    }
                    console.log("Загружена локальная база знаний references:", referencesContext);
                } catch (e) {
                    console.log("Директория references не найдена на диске, используем базу данных по умолчанию.");
                    referencesContext = defaultReferences;
                }

                updateStatus(true);
                renderIdeas();
                updateSandboxSelector();
            } catch (err) {
                console.error("Ошибка подключения папки:", err);
                alert("Папка не выбрана или ваш браузер не поддерживает File System Access API. Мы продолжим в демо-режиме (LocalStorage).");
            }
        }

        function updateStatus(connected) {
            const dot = document.getElementById('status-dot');
            const text = document.getElementById('status-text');
            if (connected) {
                dot.classList.add('connected');
                text.innerText = "📂 Папка Жизни подключена к диску";
            } else {
                dot.classList.remove('connected');
                text.innerText = "💾 Локальный демо-режим (Кликните для выбора папки)";
            }
        }

        // СОХРАНЕНИЕ ДАННЫХ
        async function saveToFilesystem() {
            // Сохраняем в LocalStorage в любом случае для надежности
            localStorage.setItem('my_life_library', JSON.stringify(ideas));

            if (!dirHandle || !jsonFileHandle || !mdFileHandle) return;

            try {
                // Запись в JSON
                const jsonWritable = await jsonFileHandle.createWritable();
                await jsonWritable.write(JSON.stringify(ideas, null, 2));
                await jsonWritable.close();

                // Запись в MD
                const mdWritable = await mdFileHandle.createWritable();
                let mdContent = `# 📖 LifeFolder (Архив мыслей)\n\nЭтот файл обновляется автоматически. Вы можете редактировать его в блокноте.\n\n---\n\n`;
                
                ideas.forEach(idea => {
                    const dateStr = new Date(idea.createdAt).toLocaleString('ru-RU', { hour12: false }).replace(',', '');
                    let emoji = '📝';
                    const cat = idea.category;
                    if (cat === 'Обо мне') emoji = '👤';
                    else if (cat === 'Здоровье') emoji = '🌿';
                    else if (cat === 'Семья') emoji = '🏠';
                    else if (cat === 'Идеи' || cat === 'Идея') emoji = '💡';
                    else if (cat === 'Проекты' || cat === 'Проект') emoji = '🛠️';
                    else if (cat === 'Жизнь' || cat === 'Воспоминание') emoji = '🌟';
                    else if (cat === 'Шаблоны' || cat === 'Инсайт') emoji = '📄';
                    else if (cat === 'Результаты') emoji = '🏆';
                    
                    mdContent += `### ${emoji} ${idea.category}\n`;
                    mdContent += `- **Дата**: ${dateStr}\n`;
                    mdContent += `- **Статус**: ${idea.status === 'growing' ? 'Растет 🌱' : 'Активно'}\n`;
                    mdContent += `> ${idea.text}\n\n---\n\n`;
                });

                await mdWritable.write(mdContent);
                await mdWritable.close();
            } catch (err) {
                console.error("Ошибка при сохранении на диск:", err);
            }
        }

        function saveToLocalStorage() {
            localStorage.setItem('my_life_library', JSON.stringify(ideas));
        }