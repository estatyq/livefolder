        // ЗВУКОВОЙ СИНТЕЗАТОР (Web Audio API)
        // ==========================================
        let audioCtx = null;
        const SoundSynth = {
            init() {
                if (!audioCtx) {
                    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                }
                if (audioCtx && audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
            },
            playClick() {
                try {
                    this.init();
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);

                    osc.frequency.setValueAtTime(140, audioCtx.currentTime);
                    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.07);

                    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.07);

                    osc.start();
                    osc.stop(audioCtx.currentTime + 0.07);
                } catch(e) { console.log("Sound error:", e); }
            },
            playWoosh() {
                try {
                    this.init();
                    const bufferSize = audioCtx.sampleRate * 0.25; // 250ms
                    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let i = 0; i < bufferSize; i++) {
                        data[i] = Math.random() * 2 - 1;
                    }

                    const noise = audioCtx.createBufferSource();
                    noise.buffer = buffer;

                    const filter = audioCtx.createBiquadFilter();
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(150, audioCtx.currentTime);
                    filter.frequency.exponentialRampToValueAtTime(700, audioCtx.currentTime + 0.1);
                    filter.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.25);

                    const gain = audioCtx.createGain();
                    gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);

                    noise.connect(filter);
                    filter.connect(gain);
                    gain.connect(audioCtx.destination);

                    noise.start();
                    noise.stop(audioCtx.currentTime + 0.25);
                } catch(e) { console.log("Sound error:", e); }
            },
            playChime() {
                try {
                    this.init();
                    const now = audioCtx.currentTime;
                    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
                    freqs.forEach((f, i) => {
                        const osc = audioCtx.createOscillator();
                        const gain = audioCtx.createGain();
                        osc.connect(gain);
                        gain.connect(audioCtx.destination);

                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(f, now + i * 0.06);

                        gain.gain.setValueAtTime(0.0, now);
                        gain.gain.linearRampToValueAtTime(0.04, now + i * 0.06 + 0.01);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.35);

                        osc.start(now + i * 0.06);
                        osc.stop(now + i * 0.06 + 0.35);
                    });
                } catch(e) { console.log("Sound error:", e); }
            },
            playCharge() {
                try {
                    this.init();
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);

                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(140, audioCtx.currentTime);
                    osc.frequency.linearRampToValueAtTime(580, audioCtx.currentTime + 1.3);

                    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
                    gain.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.9);
                    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.3);

                    osc.start();
                    osc.stop(audioCtx.currentTime + 1.3);
                } catch(e) { console.log("Sound error:", e); }
            }
        };
