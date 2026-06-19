// Модуль аудиозаписи для LifeFolder (Local-first диктофон)
// =========================================================

const AudioRecorder = {
    mediaRecorder: null,
    audioChunks: [],
    stream: null,
    isRecording: false,
    duration: 0,
    timerInterval: null,
    animationFrameId: null,

    async checkPermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (e) {
            console.error("Microphone permission denied:", e);
            return false;
        }
    },

    async start(onStopCallback, onTimeCallback, canvasVisualizer = null) {
        if (this.isRecording) return;
        
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.audioChunks = [];
            
            // Определяем поддерживаемый тип контейнера
            let mimeType = 'audio/webm';
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                mimeType = 'audio/ogg';
            }
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                mimeType = 'audio/mp4';
            }
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                mimeType = ''; // Let browser decide fallback
            }

            const options = mimeType ? { mimeType } : {};
            this.mediaRecorder = new MediaRecorder(this.stream, options);
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = async () => {
                const finalMime = this.mediaRecorder.mimeType || 'audio/webm';
                const audioBlob = new Blob(this.audioChunks, { type: finalMime });
                const base64Data = await this.blobToBase64(audioBlob);
                if (onStopCallback) onStopCallback(base64Data, audioBlob);
                this.cleanup();
            };

            this.mediaRecorder.start(250); // Fire dataavailable every 250ms
            this.isRecording = true;
            this.duration = 0;

            if (onTimeCallback) {
                onTimeCallback(0);
                this.timerInterval = setInterval(() => {
                    this.duration++;
                    onTimeCallback(this.duration);
                    if (this.duration >= 120) { // Лимит 2 минуты
                        this.stop();
                    }
                }, 1000);
            }

            if (canvasVisualizer) {
                this.startVisualizer(canvasVisualizer);
            }
        } catch (e) {
            console.error("Failed to start recording:", e);
            alert("Не удалось получить доступ к микрофону. Пожалуйста, разрешите доступ к микрофону в настройках браузера или системы.");
            this.cleanup();
        }
    },

    stop() {
        if (!this.isRecording || !this.mediaRecorder) return;
        try {
            this.mediaRecorder.stop();
        } catch(e) {
            console.error("Error stopping MediaRecorder:", e);
            this.cleanup();
        }
    },

    cancel() {
        this.cleanup();
    },

    cleanup() {
        this.isRecording = false;
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        this.mediaRecorder = null;
        this.audioChunks = [];
    },

    blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    },

    startVisualizer(canvas) {
        const ctx = canvas.getContext('2d');
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        
        try {
            const audioCtx = new AudioContextClass();
            const source = audioCtx.createMediaStreamSource(this.stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);

            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const draw = () => {
                if (!this.isRecording) {
                    try { audioCtx.close(); } catch(e) {}
                    return;
                }
                this.animationFrameId = requestAnimationFrame(draw);
                analyser.getByteFrequencyData(dataArray);

                ctx.clearRect(0, 0, canvas.width, canvas.height);
                
                const width = canvas.width;
                const height = canvas.height;
                
                // Рисуем симметричную звуковую волну (как в iOS)
                ctx.fillStyle = '#a78bfa'; // var(--accent-purple)
                const barWidth = (width / bufferLength) * 0.8;
                let x = 0;

                for (let i = 0; i < bufferLength; i++) {
                    const value = dataArray[i];
                    // Высота бара зависит от частоты
                    const percent = value / 255;
                    const barHeight = height * percent * 0.9;
                    
                    // Центрируем бары по вертикали
                    const y = (height - barHeight) / 2;
                    
                    // Рисуем скругленные бары
                    ctx.beginPath();
                    ctx.roundRect(x, y, barWidth, barHeight, 4);
                    ctx.fill();
                    
                    x += barWidth + 3;
                }
            };
            draw();
        } catch (e) {
            console.warn("Visualizer failed to init:", e);
        }
    }
};
