// Логика Мастерской Мира (Глобальный Фид)
        // ==========================================
        // ГЛОБАЛЬНЫЙ ФИД, ТОАСТЫ И АВТО-ТЗ В КОЛЛАЙДЕРЕ
        // ==========================================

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

                card.innerHTML = `
                    <div class="thought-meta">
                        <div class="meta-left">
                            <span class="cat-tag" data-cat="${item.category || 'Идея'}">${item.category || 'Идея'}</span>
                            <span style="font-size: 0.75rem; color: var(--accent-purple); font-weight: 600; margin-left: 0.5rem;">${item.creator || '@аноним'}</span>
                        </div>
                        <div class="card-actions" style="display: flex; gap: 0.4rem; align-items: center;">
                            <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #f43f5e; border-color: rgba(244, 63, 94, 0.3); background: rgba(244, 63, 94, 0.05);" onclick="likeFeedIdea('${item.id}')">❤️ ${item.likes || 0}</button>
                            <button class="filter-btn" style="padding: 2px 8px; font-size: 0.7rem; color: #3b82f6; border-color: rgba(59, 130, 246, 0.3); background: rgba(59, 130, 246, 0.05);" onclick="forkIdea('${item.id}')">📥 Fork</button>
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

        function likeFeedIdea(id) {
            const item = feedProjects.find(p => p.id === id);
            if (item) {
                item.likes = (item.likes || 0) + 1;
                try { SoundSynth.playClick(); } catch(e) {}
                renderFeed();
            }
        }

        function forkIdea(id) {
            const item = feedProjects.find(p => p.id === id);
            if (!item) return;

            const newIdea = {
                id: "forked-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
                text: `[Fork с Мастерской Мира от ${item.creator}] ${item.text}`,
                category: item.category || "Идея",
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
                const newFeedItem = {
                    id: "feed-" + Date.now(),
                    originalId: id,
                    text: idea.text,
                    category: idea.category || "Идея",
                    creator: "@вы",
                    likes: 0,
                    teamSpecs: idea.teamSpecs ? JSON.parse(JSON.stringify(idea.teamSpecs)) : {}
                };
                
                feedProjects.unshift(newFeedItem);
                try { SoundSynth.playChime(); } catch(e) {}
                showToast("🚀 Успешно опубликовано в Мастерскую Мира!");
                renderFeed();
            }, 1200);
        }