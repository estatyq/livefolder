// Логика визуального Сада Идей (HTML5 Canvas)
        // ==========================================
        // ИНТЕРАКТИВНЫЙ САД ИДЕЙ (Canvas-физика)
        // ==========================================
        let gardenCanvas = null;
        let gardenCtx = null;
        let gardenNodes = [];
        let gardenAnimationId = null;
        let gardenHoveredNode = null;
        let gardenMouseX = 0;
        let gardenMouseY = 0;
        let gardenIsMouseIn = false;
        let gardenMode = 'float'; // 'float' или 'brain'

        const categoryColors = {
            "Идея": "#10b981",       // Изумрудный
            "Воспоминание": "#3b82f6", // Голубой
            "Инсайт": "#8b5cf6",       // Фиолетовый
            "Проект": "#f59e0b"        // Золотой
        };

        class IdeaNode {
            constructor(idea, canvasWidth, canvasHeight) {
                this.idea = idea;
                this.x = Math.random() * (canvasWidth - 160) + 80;
                this.y = Math.random() * (canvasHeight - 160) + 80;
                this.vx = (Math.random() - 0.5) * 0.4;
                this.vy = (Math.random() - 0.5) * 0.4;
                this.baseRadius = 14 + Math.min(idea.text.length / 25, 12);
                this.radius = this.baseRadius;
                this.color = categoryColors[idea.category] || "#10b981";
                this.glowPhase = Math.random() * Math.PI * 2;
                this.hoverProgress = 0;
            }

            update(width, height) {
                if (gardenMode === 'brain') {
                    // Силы притяжения к центру категории в режиме Мозга
                    const categoryCenters = {
                        "Идея": { xPercent: 0.28, yPercent: 0.35 },
                        "Воспоминание": { xPercent: 0.72, yPercent: 0.35 },
                        "Инсайт": { xPercent: 0.28, yPercent: 0.65 },
                        "Проект": { xPercent: 0.72, yPercent: 0.65 }
                    };
                    const center = categoryCenters[this.idea.category] || { xPercent: 0.5, yPercent: 0.5 };
                    const targetX = width * center.xPercent;
                    const targetY = height * center.yPercent;
                    
                    const dxCenter = targetX - this.x;
                    const dyCenter = targetY - this.y;
                    const distCenter = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter);
                    
                    if (distCenter > 5) {
                        const force = Math.min(distCenter * 0.0018, 0.25);
                        this.vx += (dxCenter / distCenter) * force;
                        this.vy += (dyCenter / distCenter) * force;
                    }

                    // Дополнительное притяжение между соседними узлами одной категории
                    for (let other of gardenNodes) {
                        if (other === this || other.idea.category !== this.idea.category) continue;
                        const dx = other.x - this.x;
                        const dy = other.y - this.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist > 80 && dist < 250) {
                            // Легкое натяжение связей
                            const springForce = (dist - 80) * 0.00015;
                            this.vx += (dx / dist) * springForce;
                            this.vy += (dy / dist) * springForce;
                        }
                    }
                } else {
                    // Легкое хаотичное колыхание
                    this.vx += (Math.random() - 0.5) * 0.03;
                    this.vy += (Math.random() - 0.5) * 0.03;
                }

                // Лимит скорости (в режиме графа скорость может быть чуть выше для стягивания)
                const maxSpeed = gardenMode === 'brain' ? 1.8 : 0.8;
                const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
                if (speed > maxSpeed) {
                    this.vx = (this.vx / speed) * maxSpeed;
                    this.vy = (this.vy / speed) * maxSpeed;
                }

                // Перемещение
                this.x += this.vx;
                this.y += this.vy;

                // Сопротивление (более сильное в режиме мозга для затухания колебаний)
                const friction = gardenMode === 'brain' ? 0.92 : 0.99;
                this.vx *= friction;
                this.vy *= friction;

                this.glowPhase += 0.015;

                // Упругий отскок от границ холста
                const margin = this.radius + 15;
                if (this.x < margin) { this.x = margin; this.vx *= -0.6; }
                if (this.x > width - margin) { this.x = width - margin; this.vx *= -0.6; }
                if (this.y < margin) { this.y = margin; this.vy *= -0.6; }
                if (this.y > height - margin) { this.y = height - margin; this.vy *= -0.6; }

                // Реагирование на курсор (легкое разбегание)
                if (gardenIsMouseIn) {
                    const dx = gardenMouseX - this.x;
                    const dy = gardenMouseY - this.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const interactionRadius = 130;

                    if (dist < interactionRadius && dist > 0) {
                        const force = (interactionRadius - dist) / interactionRadius;
                        this.vx -= (dx / dist) * force * 0.15;
                        this.vy -= (dy / dist) * force * 0.15;
                    }
                }

                // Взаимное расталкивание сфер (более плотное в режиме мозга)
                for (let other of gardenNodes) {
                    if (other === this) continue;
                    const dx = other.x - this.x;
                    const dy = other.y - this.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    // Если одной категории в режиме мозга - держим расстояние побольше для читаемости
                    const space = (gardenMode === 'brain' && other.idea.category === this.idea.category) ? 40 : 30;
                    const minDist = this.radius + other.radius + space;

                    if (dist < minDist && dist > 0) {
                        const overlap = minDist - dist;
                        const force = (overlap / minDist) * 0.12;
                        this.vx -= (dx / dist) * force;
                        this.vy -= (dy / dist) * force;
                    }
                }

                // Плавное изменение радиуса при наведении
                const isHovered = (gardenHoveredNode === this);
                if (isHovered) {
                    this.hoverProgress += (1 - this.hoverProgress) * 0.15;
                } else {
                    this.hoverProgress += (0 - this.hoverProgress) * 0.1;
                }
                this.radius = this.baseRadius + this.hoverProgress * 8;
            }

            draw(ctx) {
                const pulse = Math.sin(this.glowPhase) * 0.12 + 0.88;
                const alpha = 0.25 + this.hoverProgress * 0.45;

                ctx.save();
                
                // 1. Внешнее объемное свечение (радиальный градиент)
                const grad = ctx.createRadialGradient(
                    this.x, this.y, this.radius * 0.15, 
                    this.x, this.y, this.radius * (2.2 + this.hoverProgress * 1.2)
                );
                grad.addColorStop(0, this.color);
                grad.addColorStop(0.25, this.color);
                grad.addColorStop(0.7, this.color + "22"); // полупрозрачный
                grad.addColorStop(1, "transparent");
                
                ctx.fillStyle = grad;
                ctx.globalAlpha = alpha * pulse;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius * (2.2 + this.hoverProgress * 1.2), 0, Math.PI * 2);
                ctx.fill();

                // 2. Ядро сферы
                ctx.globalAlpha = 0.85;
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 12;
                ctx.shadowColor = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius * 0.55, 0, Math.PI * 2);
                ctx.fill();

                // 3. Белый центр (эффект лампочки)
                ctx.globalAlpha = 1.0;
                ctx.fillStyle = "#ffffff";
                ctx.shadowBlur = 4;
                ctx.shadowColor = "#ffffff";
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius * 0.18, 0, Math.PI * 2);
                ctx.fill();

                // 4. Текстовая плашка категории при наведении
                if (this.hoverProgress > 0.4) {
                    ctx.shadowBlur = 0;
                    ctx.font = `bold 10px 'Outfit', sans-serif`;
                    ctx.fillStyle = this.color;
                    ctx.textAlign = "center";
                    ctx.fillText(this.idea.category.toUpperCase(), this.x, this.y - this.radius - 10);
                }

                ctx.restore();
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
            
            // Заполняем сад узлами на основе реальных идей
            gardenNodes = ideas.map(idea => new IdeaNode(idea, gardenCanvas.width, gardenCanvas.height));
            
            // Слушатели событий
            gardenCanvas.addEventListener('mousemove', handleGardenMouseMove);
            gardenCanvas.addEventListener('mouseleave', handleGardenMouseLeave);
            gardenCanvas.addEventListener('mouseenter', handleGardenMouseEnter);
            gardenCanvas.addEventListener('click', handleGardenClick);
            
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

        function handleGardenMouseMove(e) {
            if (!gardenCanvas) return;
            const rect = gardenCanvas.getBoundingClientRect();
            gardenMouseX = e.clientX - rect.left;
            gardenMouseY = e.clientY - rect.top;
            gardenIsMouseIn = true;
            
            // Проверка коллизии мыши с узлами
            let found = null;
            for (let node of gardenNodes) {
                const dx = gardenMouseX - node.x;
                const dy = gardenMouseY - node.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                // Зона ховера чуть больше радиуса узла для удобства
                if (dist < node.radius + 20) {
                    found = node;
                    break;
                }
            }
            
            gardenHoveredNode = found;
            updateGardenTooltip();
        }

        function handleGardenMouseLeave() {
            gardenIsMouseIn = false;
            gardenHoveredNode = null;
            updateGardenTooltip();
        }

        function handleGardenMouseEnter() {
            gardenIsMouseIn = true;
        }

        function handleGardenClick() {
            if (gardenHoveredNode) {
                flipOracleCard(gardenHoveredNode.idea);
            }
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
            
            // Отрисовка Obsidian-сетки
            drawGardenGrid();
            
            // Отрисовка сопряжений (силовых линий) между близкими идеями
            drawGardenConnections();

            // Обновление и отрисовка сфер
            gardenNodes.forEach(node => {
                node.update(gardenCanvas.width, gardenCanvas.height);
                node.draw(gardenCtx);
            });

            gardenAnimationId = requestAnimationFrame(animateGarden);
        }

        function drawGardenGrid() {
            const gridSize = 45;
            gardenCtx.save();
            gardenCtx.strokeStyle = "rgba(255, 255, 255, 0.015)";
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

        function drawGardenConnections() {
            gardenCtx.save();
            const isBrain = (gardenMode === 'brain');
            
            for (let i = 0; i < gardenNodes.length; i++) {
                for (let j = i + 1; j < gardenNodes.length; j++) {
                    const n1 = gardenNodes[i];
                    const n2 = gardenNodes[j];
                    const dx = n2.x - n1.x;
                    const dy = n2.y - n1.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    if (isBrain) {
                        // В режиме мозга связываем только ноды одной категории и делаем их яркими
                        if (n1.idea.category === n2.idea.category) {
                            const maxDist = 220;
                            if (dist < maxDist) {
                                const alpha = ((maxDist - dist) / maxDist) * 0.28;
                                const grad = gardenCtx.createLinearGradient(n1.x, n1.y, n2.x, n2.y);
                                grad.addColorStop(0, n1.color);
                                grad.addColorStop(1, n2.color);
                                
                                gardenCtx.strokeStyle = grad;
                                gardenCtx.lineWidth = 1.8;
                                gardenCtx.globalAlpha = alpha;
                                gardenCtx.beginPath();
                                gardenCtx.moveTo(n1.x, n1.y);
                                gardenCtx.lineTo(n2.x, n2.y);
                                gardenCtx.stroke();
                            }
                        }
                    } else {
                        // В обычном режиме Сада соединяем все близкие ноды
                        const maxDist = 160;
                        if (dist < maxDist) {
                            const alpha = ((maxDist - dist) / maxDist) * 0.08;
                            const grad = gardenCtx.createLinearGradient(n1.x, n1.y, n2.x, n2.y);
                            grad.addColorStop(0, n1.color);
                            grad.addColorStop(1, n2.color);
                            
                            gardenCtx.strokeStyle = grad;
                            gardenCtx.lineWidth = 1;
                            gardenCtx.globalAlpha = alpha;
                            gardenCtx.beginPath();
                            gardenCtx.moveTo(n1.x, n1.y);
                            gardenCtx.lineTo(n2.x, n2.y);
                            gardenCtx.stroke();
                        }
                    }
                }
            }
            gardenCtx.restore();
        }

        function changeGardenMode(mode) {
            try { SoundSynth.playClick(); } catch(e) {}
            gardenMode = mode;
            
            const floatBtn = document.getElementById('btn-mode-float');
            const brainBtn = document.getElementById('btn-mode-brain');
            if (floatBtn && brainBtn) {
                if (mode === 'float') {
                    floatBtn.classList.add('active');
                    floatBtn.style.background = 'rgba(255, 255, 255, 0.08)';
                    brainBtn.classList.remove('active');
                    brainBtn.style.background = 'transparent';
                } else {
                    brainBtn.classList.add('active');
                    brainBtn.style.background = 'rgba(255, 255, 255, 0.08)';
                    floatBtn.classList.remove('active');
                    floatBtn.style.background = 'transparent';
                }
            }
        }