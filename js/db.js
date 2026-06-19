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
        
        // Определение нативного мобильного окружения Capacitor (Android/iOS)
        const isNative = typeof window !== 'undefined' && !!window.Capacitor;
        const Filesystem = isNative ? window.Capacitor.Plugins.Filesystem : null;

        // Вспомогательные функции DB
        function closeWelcomeModal() {
            document.getElementById('welcome-modal').classList.remove('active');
            localStorage.setItem('life_folder_welcomed', 'true');
        }

        // Проверка разрешений на Android
        async function checkAndroidPermissions() {
            if (!Filesystem) return false;
            try {
                let perm = await Filesystem.checkPermissions();
                if (perm.publicStorage !== 'granted') {
                    perm = await Filesystem.requestPermissions();
                }
                return perm.publicStorage === 'granted';
            } catch (e) {
                console.warn("Ошибка при запросе разрешений файловой системы Android:", e);
                return true; // Продолжаем в надежде, что права есть
            }
        }

        // ПОДКЛЮЧЕНИЕ ПАПКИ ЧЕРЕЗ FILE SYSTEM ACCESS API
        async function initFolderConnection() {
            closeWelcomeModal();
            await connectFolder();
        }

        async function connectFolder() {
            if (isNative) {
                try {
                    await checkAndroidPermissions();
                    
                    // Создаем директорию LifeFolder в Документах, если её нет
                    try {
                        await Filesystem.mkdir({
                            path: 'LifeFolder',
                            directory: 'DOCUMENTS',
                            recursive: true
                        });
                    } catch (mkdirError) {
                        console.log("Папка LifeFolder уже существует или создана:", mkdirError);
                    }

                    // Читаем library.json на Android
                    let text = '';
                    try {
                        const fileData = await Filesystem.readFile({
                            path: 'LifeFolder/library.json',
                            directory: 'DOCUMENTS',
                            encoding: 'utf8'
                        });
                        text = fileData.data;
                    } catch (readError) {
                        console.log("library.json не найден на Android, будет создан при сохранении:", readError);
                    }

                    if (text && text.trim() !== '') {
                        try {
                            ideas = JSON.parse(text);
                        } catch(e) {
                            console.warn("Файл library.json пуст или поврежден, используем LocalStorage", e);
                        }
                    } else {
                        // Загружаем из localStorage, если есть, или оставляем дефолтные идеи
                        const stored = localStorage.getItem('my_life_library');
                        if (stored) {
                            try {
                                ideas = JSON.parse(stored);
                            } catch (e) {
                                ideas = typeof defaultIdeas !== 'undefined' ? [...defaultIdeas] : [];
                            }
                        } else {
                            ideas = typeof defaultIdeas !== 'undefined' ? [...defaultIdeas] : [];
                        }
                        await saveToFilesystem();
                    }

                    // Читаем справочники из папки references на Android
                    try {
                        const readdirResult = await Filesystem.readdir({
                            path: 'LifeFolder/references',
                            directory: 'DOCUMENTS'
                        });
                        referencesContext = "";
                        for (const fileEntry of readdirResult.files) {
                            try {
                                const refFileData = await Filesystem.readFile({
                                    path: `LifeFolder/references/${fileEntry.name}`,
                                    directory: 'DOCUMENTS',
                                    encoding: 'utf8'
                                });
                                referencesContext += `\n--- Справочный файл: ${fileEntry.name} ---\n${refFileData.data}\n`;
                            } catch (e) {
                                console.warn("Не удалось прочитать справочный файл на Android:", fileEntry.name, e);
                            }
                        }
                        console.log("Загружена локальная база знаний references (Android):", referencesContext);
                    } catch (e) {
                        console.log("Директория references не найдена на Android, используем базу данных по умолчанию.");
                        referencesContext = typeof defaultReferences !== 'undefined' ? defaultReferences : "";
                        // Создаем директорию references
                        try {
                            await Filesystem.mkdir({
                                path: 'LifeFolder/references',
                                directory: 'DOCUMENTS',
                                recursive: true
                            });
                        } catch (mkdirErr) {
                            console.log("Не удалось создать references на Android:", mkdirErr);
                        }
                    }

                    updateStatus(true);
                    renderIdeas();
                    updateSandboxSelector();
                } catch (err) {
                    console.error("Ошибка подключения папки на Android:", err);
                    alert("Не удалось получить доступ к файловой системе Android. Приложение работает в режиме LocalStorage.");
                    updateStatus(false);
                }
                return;
            }

            // Стандартный веб-браузер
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
                    referencesContext = typeof defaultReferences !== 'undefined' ? defaultReferences : "";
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
                if (isNative) {
                    text.innerText = _t('status_native_connected');
                } else {
                    text.innerText = _t('status_web_connected');
                }
            } else {
                dot.classList.remove('connected');
                if (isNative) {
                    text.innerText = _t('status_native_disconnected');
                } else {
                    text.innerText = _t('status_web_disconnected');
                }
            }
        }

        // СОХРАНЕНИЕ ДАННЫХ
        async function saveToFilesystem() {
            // Сохраняем в LocalStorage в любом случае для надежности
            localStorage.setItem('my_life_library', JSON.stringify(ideas));

            if (isNative) {
                try {
                    // Запись в JSON на Android
                    await Filesystem.writeFile({
                        path: 'LifeFolder/library.json',
                        directory: 'DOCUMENTS',
                        data: JSON.stringify(ideas, null, 2),
                        encoding: 'utf8'
                    });

                    // Запись в MD на Android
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

                    await Filesystem.writeFile({
                        path: 'LifeFolder/library.md',
                        directory: 'DOCUMENTS',
                        data: mdContent,
                        encoding: 'utf8'
                    });
                } catch (err) {
                    console.error("Ошибка при сохранении на диск на Android:", err);
                }
                return;
            }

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