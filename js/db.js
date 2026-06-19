// ДАННЫЕ И СОСТОЯНИЕ
        let dirHandle = null;
        let jsonFileHandle = null;
        let mdFileHandle = null;
        let ideas = [];
        let isEncrypted = false;
        let currentPassword = "";
        let pendingEncryptedData = "";
        let chats = [];
        let profile = { nickname: "@username", avatar: "👤" };
        let selectedCategoryVal = "Проекты";
        let currentFilterCategory = "Все";
        let selectedColliderIds = [];
        let geminiApiKey = "";
        let apiProxyUrl = "";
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
                    
                    // Создаем директорию LiveFolder в Документах, если её нет
                    try {
                        await Filesystem.mkdir({
                            path: 'LiveFolder',
                            directory: 'DOCUMENTS',
                            recursive: true
                        });
                    } catch (mkdirError) {
                        console.log("Папка LiveFolder уже существует или создана:", mkdirError);
                    }

                    // Читаем library.json на Android
                    let text = '';
                    try {
                        const fileData = await Filesystem.readFile({
                            path: 'LiveFolder/library.json',
                            directory: 'DOCUMENTS',
                            encoding: 'utf8'
                        });
                        text = fileData.data;
                    } catch (readError) {
                        console.log("library.json не найден на Android, будет создан при сохранении:", readError);
                    }

                    if (text && text.trim() !== '') {
                        const isPending = checkAndLoadData(text);
                        if (!isPending) {
                            renderIdeas();
                            updateSandboxSelector();
                        }
                    } else {
                        // Загружаем из localStorage, если есть, или оставляем дефолтные идеи
                        const stored = localStorage.getItem('my_life_library');
                        if (stored) {
                            checkAndLoadData(stored);
                        } else {
                            ideas = typeof defaultIdeas !== 'undefined' ? [...defaultIdeas] : [];
                            chats = [];
                            profile = { nickname: "@username", avatar: "👤" };
                        }
                        await saveToFilesystem();
                    }

                    // Читаем справочники из папки references на Android
                    try {
                        const readdirResult = await Filesystem.readdir({
                            path: 'LiveFolder/references',
                            directory: 'DOCUMENTS'
                        });
                        referencesContext = "";
                        for (const fileEntry of readdirResult.files) {
                            try {
                                const refFileData = await Filesystem.readFile({
                                    path: `LiveFolder/references/${fileEntry.name}`,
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
                                path: 'LiveFolder/references',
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
            // Feature-detection: File System Access API есть только в Chrome/Edge на десктопе.
            // В Firefox, Safari и любых мобильных браузерах showDirectoryPicker отсутствует —
            // тогда честно сообщаем и работаем через LocalStorage (данные не теряются).
            if (typeof window.showDirectoryPicker !== 'function') {
                updateStatus(false);
                if (typeof showToast === 'function') {
                    showToast("📁 Прямое подключение папки недоступно в этом браузере. Данные сохраняются локально (LocalStorage). Для папки на диске откройте приложение в Chrome или Edge на компьютере.");
                } else {
                    alert("Прямое подключение папки доступно только в Chrome/Edge на компьютере. Сейчас приложение работает в локальном режиме (LocalStorage) — данные сохраняются.");
                }
                return;
            }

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
                    const isPending = checkAndLoadData(text);
                    if (!isPending) {
                        renderIdeas();
                        updateSandboxSelector();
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
                // Пользователь просто закрыл диалог выбора папки — это не ошибка, молчим.
                if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) {
                    console.log("Выбор папки отменён пользователем.");
                    return;
                }
                console.error("Ошибка подключения папки:", err);
                if (typeof showToast === 'function') {
                    showToast("⚠️ Не удалось подключить папку. Данные продолжают сохраняться локально (LocalStorage).");
                } else {
                    alert("Не удалось подключить папку. Мы продолжим в локальном режиме (LocalStorage) — данные сохраняются.");
                }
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
            // Build the state dictionary
            const state = {
                ideas: ideas,
                chats: chats,
                profile: profile
            };
            const jsonText = JSON.stringify(state, null, 2);
            
            let dataToSave = jsonText;
            if (isEncrypted && currentPassword) {
                dataToSave = await CryptoEngine.encrypt(jsonText, currentPassword);
            }

            // Save to LocalStorage for safety
            localStorage.setItem('my_life_library', dataToSave);

            // Generate library.md content
            let mdContent = "";
            if (isEncrypted) {
                mdContent = `# 🔒 LiveFolder (Зашифрованный архив)\n\nДанный архив зашифрован паролем. Для просмотра и редактирования откройте приложение LiveFolder.\n\n`;
            } else {
                mdContent = `# 📖 LiveFolder (Архив мыслей)\n\nЭтот файл обновляется автоматически. Вы можете редактировать его в блокноте.\n\n---\n\n`;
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
            }

            if (isNative) {
                try {
                    // Запись в JSON на Android
                    await Filesystem.writeFile({
                        path: 'LiveFolder/library.json',
                        directory: 'DOCUMENTS',
                        data: dataToSave,
                        encoding: 'utf8'
                    });

                    // Запись в MD на Android
                    await Filesystem.writeFile({
                        path: 'LiveFolder/library.md',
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
                await jsonWritable.write(dataToSave);
                await jsonWritable.close();

                // Запись в MD
                const mdWritable = await mdFileHandle.createWritable();
                await mdWritable.write(mdContent);
                await mdWritable.close();
            } catch (err) {
                console.error("Ошибка при сохранении на диск:", err);
            }
        }

        async function saveToLocalStorage() {
            // Build the state dictionary
            const state = {
                ideas: ideas,
                chats: chats,
                profile: profile
            };
            const jsonText = JSON.stringify(state);

            if (isEncrypted && currentPassword) {
                const enc = await CryptoEngine.encrypt(jsonText, currentPassword);
                localStorage.setItem('my_life_library', enc);
            } else {
                localStorage.setItem('my_life_library', jsonText);
            }
        }

        // --- КРИПТОГРАФИЧЕСКИЙ ДВИЖОК ---
        
        // RC4 Key Stretching
        function stretchKeyRC4(password, salt, iterations = 5000) {
            let key = password + salt;
            for (let i = 0; i < iterations; i++) {
                let hash = 0;
                for (let j = 0; j < key.length; j++) {
                    hash = (hash << 5) - hash + key.charCodeAt(j);
                    hash |= 0;
                }
                key = hash.toString(16) + key;
            }
            return key;
        }

        // RC4 Cipher
        function rc4(key, str) {
            let s = [], j = 0, x, res = '';
            for (let i = 0; i < 256; i++) s[i] = i;
            for (let i = 0; i < 256; i++) {
                j = (j + s[i] + key.charCodeAt(i % key.length)) % 256;
                x = s[i]; s[i] = s[j]; s[j] = x;
            }
            let i = 0; j = 0;
            for (let y = 0; y < str.length; y++) {
                i = (i + 1) % 256;
                j = (j + s[i]) % 256;
                x = s[i]; s[i] = s[j]; s[j] = x;
                res += String.fromCharCode(str.charCodeAt(y) ^ s[(s[i] + s[j]) % 256]);
            }
            return res;
        }

        function encryptRC4(text, password) {
            const salt = "livefolder-rc4-salt";
            const stretchedKey = stretchKeyRC4(password, salt, 1000);
            const encrypted = rc4(stretchedKey, text);
            return btoa(unescape(encodeURIComponent(encrypted)));
        }

        function decryptRC4(ciphertext, password) {
            try {
                const salt = "livefolder-rc4-salt";
                const stretchedKey = stretchKeyRC4(password, salt, 1000);
                const encrypted = decodeURIComponent(escape(atob(ciphertext)));
                return rc4(stretchedKey, encrypted);
            } catch (e) {
                throw new Error("Invalid decryption key or corrupted data");
            }
        }

        // Web Crypto API AES-GCM 256-bit + PBKDF2
        async function deriveKeyWebCrypto(password, saltBytes, iterations = 100000) {
            const encoder = new TextEncoder();
            const passwordKey = await window.crypto.subtle.importKey(
                "raw",
                encoder.encode(password),
                { name: "PBKDF2" },
                false,
                ["deriveKey"]
            );
            return await window.crypto.subtle.deriveKey(
                {
                    name: "PBKDF2",
                    salt: saltBytes,
                    iterations: iterations,
                    hash: "SHA-256"
                },
                passwordKey,
                { name: "AES-GCM", length: 256 },
                false,
                ["encrypt", "decrypt"]
            );
        }

        async function encryptWebCrypto(text, password) {
            const encoder = new TextEncoder();
            const saltBytes = window.crypto.getRandomValues(new Uint8Array(16));
            const ivBytes = window.crypto.getRandomValues(new Uint8Array(12));
            
            const key = await deriveKeyWebCrypto(password, saltBytes, 100000);
            const encryptedBytes = await window.crypto.subtle.encrypt(
                { name: "AES-GCM", iv: ivBytes },
                key,
                encoder.encode(text)
            );
            
            const combined = new Uint8Array(saltBytes.length + ivBytes.length + encryptedBytes.byteLength);
            combined.set(saltBytes, 0);
            combined.set(ivBytes, saltBytes.length);
            combined.set(new Uint8Array(encryptedBytes), saltBytes.length + ivBytes.length);
            
            let binary = "";
            for (let i = 0; i < combined.length; i++) {
                binary += String.fromCharCode(combined[i]);
            }
            return btoa(binary);
        }

        async function decryptWebCrypto(base64Ciphertext, password) {
            const decoder = new TextDecoder();
            const binary = atob(base64Ciphertext);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            
            const saltBytes = bytes.slice(0, 16);
            const ivBytes = bytes.slice(16, 28);
            const encryptedBytes = bytes.slice(28);
            
            const key = await deriveKeyWebCrypto(password, saltBytes, 100000);
            const decryptedBytes = await window.crypto.subtle.decrypt(
                { name: "AES-GCM", iv: ivBytes },
                key,
                encryptedBytes
            );
            
            return decoder.decode(decryptedBytes);
        }

        const CryptoEngine = {
            isWebCryptoAvailable() {
                return typeof window !== 'undefined' && window.crypto && window.crypto.subtle;
            },
            
            async encrypt(text, password) {
                if (this.isWebCryptoAvailable()) {
                    try {
                        return "webcrypto:" + await encryptWebCrypto(text, password);
                    } catch (e) {
                        console.warn("WebCrypto failed, falling back to RC4:", e);
                        return "rc4:" + encryptRC4(text, password);
                    }
                } else {
                    return "rc4:" + encryptRC4(text, password);
                }
            },
            
            async decrypt(ciphertext, password) {
                if (ciphertext.startsWith("webcrypto:")) {
                    const actualCipher = ciphertext.substring("webcrypto:".length);
                    return await decryptWebCrypto(actualCipher, password);
                } else if (ciphertext.startsWith("rc4:")) {
                    const actualCipher = ciphertext.substring("rc4:".length);
                    return decryptRC4(actualCipher, password);
                } else {
                    try {
                        return await decryptWebCrypto(ciphertext, password);
                    } catch (e) {
                        return decryptRC4(ciphertext, password);
                    }
                }
            }
        };

        // --- ДАТАБЕЙС ШЕРИНГ И ИНИЦИАЛИЗАЦИЯ ---

        function checkAndLoadData(rawData) {
            if (!rawData || rawData.trim() === '') return false;
            
            if (rawData.startsWith("webcrypto:") || rawData.startsWith("rc4:")) {
                pendingEncryptedData = rawData;
                showDecryptModal();
                return true;
            }
            
            try {
                const data = JSON.parse(rawData);
                if (data && typeof data === 'object' && ('ideas' in data || 'chats' in data)) {
                    ideas = data.ideas || [];
                    chats = data.chats || [];
                    profile = data.profile || { nickname: "@username", avatar: "👤" };
                } else if (Array.isArray(data)) {
                    ideas = data;
                    chats = [];
                    profile = { nickname: "@username", avatar: "👤" };
                }
                isEncrypted = false;
                currentPassword = "";
                
                // Sync settings UI
                const check = document.getElementById('crypto-enable-check');
                if (check) check.checked = false;
                const section = document.getElementById('crypto-password-section');
                if (section) section.style.display = 'none';
                
                return false;
            } catch (e) {
                console.warn("Failed to parse plaintext JSON:", e);
                return false;
            }
        }

        function showDecryptModal() {
            const modal = document.getElementById('decrypt-modal');
            if (modal) modal.classList.add('active');
        }

        function closeDecryptModal() {
            const modal = document.getElementById('decrypt-modal');
            if (modal) modal.classList.remove('active');
        }

        async function unlockDatabase() {
            const input = document.getElementById('decrypt-password-input');
            if (!input) return;
            const pwd = input.value;
            if (!pwd) {
                alert("Пожалуйста, введите пароль!");
                return;
            }
            
            try {
                const decryptedText = await CryptoEngine.decrypt(pendingEncryptedData, pwd);
                const data = JSON.parse(decryptedText);
                
                ideas = data.ideas || [];
                chats = data.chats || [];
                profile = data.profile || { nickname: "@username", avatar: "👤" };
                
                currentPassword = pwd;
                isEncrypted = true;
                
                // Sync settings UI
                const check = document.getElementById('crypto-enable-check');
                if (check) check.checked = true;
                const section = document.getElementById('crypto-password-section');
                if (section) section.style.display = 'flex';
                
                closeDecryptModal();
                await saveToFilesystem();
                
                // Refresh UI views
                renderIdeas();
                if (typeof renderChats === 'function') renderChats();
                if (typeof updateProfileUI === 'function') updateProfileUI();
                updateSandboxSelector();
                
                showToast("🔓 База данных успешно расшифрована!");
            } catch (e) {
                alert("Неверный пароль или поврежденный файл!");
                console.error(e);
            }
        }

        function toggleEncryption(checked) {
            const pwdSection = document.getElementById('crypto-password-section');
            if (checked) {
                pwdSection.style.display = 'flex';
            } else {
                if (confirm("Вы уверены, что хотите отключить шифрование? Ваша база данных будет сохранена в открытом виде.")) {
                    isEncrypted = false;
                    currentPassword = "";
                    localStorage.removeItem('life_folder_encrypted');
                    pwdSection.style.display = 'none';
                    document.getElementById('crypto-password-input').value = "";
                    saveToFilesystem();
                    showToast("🔓 Шифрование отключено. База данных сохранена в открытом виде.");
                } else {
                    document.getElementById('crypto-enable-check').checked = true;
                }
            }
        }

        async function setPassword() {
            const pwdInput = document.getElementById('crypto-password-input');
            const pwd = pwdInput ? pwdInput.value.trim() : "";
            if (!pwd) {
                showToast("⚠️ Пожалуйста, введите пароль!");
                return;
            }
            
            currentPassword = pwd;
            isEncrypted = true;
            localStorage.setItem('life_folder_encrypted', 'true');
            
            await saveToFilesystem();
            showToast("🔒 База данных успешно зашифрована новым паролем!");
        }

        function exportDatabase() {
            try {
                const data = localStorage.getItem('my_life_library');
                if (!data) {
                    const state = {
                        ideas: ideas,
                        chats: chats,
                        profile: profile
                    };
                    const jsonText = JSON.stringify(state, null, 2);
                    downloadFile(jsonText, `livefolder_backup_${new Date().toISOString().slice(0,10)}.json`);
                } else {
                    const isEnc = data.startsWith("webcrypto:") || data.startsWith("rc4:");
                    const ext = isEnc ? "enc" : "json";
                    downloadFile(data, `livefolder_backup_${new Date().toISOString().slice(0,10)}.${ext}`);
                }
                showToast("📥 Экспорт базы данных выполнен успешно!");
            } catch (err) {
                console.error("Ошибка при экспорте базы данных:", err);
                showToast("⚠️ Ошибка при экспорте базы данных!");
            }
        }

        function downloadFile(content, fileName) {
            const blob = new Blob([content], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        function triggerDatabaseImport() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json,.enc';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) return;
                
                const reader = new FileReader();
                reader.onload = async (event) => {
                    const content = event.target.result;
                    try {
                        const isPending = checkAndLoadData(content);
                        if (isPending) {
                            showToast("🔓 Файл зашифрован. Введите пароль для разблокировки!");
                        } else {
                            await saveToFilesystem();
                            renderIdeas();
                            if (typeof renderFeed === 'function') renderFeed();
                            if (typeof renderChatList === 'function') renderChatList();
                            if (typeof renderCollaborations === 'function') renderCollaborations();
                            if (typeof updateProfileUI === 'function') updateProfileUI();
                            if (typeof updateSandboxSelector === 'function') updateSandboxSelector();
                            showToast("📤 База данных успешно импортирована!");
                        }
                    } catch (err) {
                        console.error("Ошибка при импорте базы данных:", err);
                        alert("Ошибка импорта! Убедитесь, что файл имеет верный формат.");
                    }
                };
                reader.readAsText(file);
            };
            input.click();
        }