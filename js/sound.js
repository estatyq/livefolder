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
            },
            
            ambientInterval: null,
            ambientOscs: [],
            ambientGain: null,
            ambientPlaying: false,
            
            toggleAmbient() {
                try {
                    this.init();
                    if (this.ambientPlaying) {
                        this.stopAmbient();
                        return false;
                    } else {
                        this.startAmbient();
                        return true;
                    }
                } catch(e) {
                    console.log("Ambient error:", e);
                    return false;
                }
            },
            
            startAmbient() {
                if (this.ambientPlaying && this.ambientInterval) return;
                this.ambientPlaying = true;
                
                this.ambientGain = audioCtx.createGain();
                this.ambientGain.gain.setValueAtTime(0, audioCtx.currentTime);
                this.ambientGain.gain.linearRampToValueAtTime(0.04, audioCtx.currentTime + 2.0);
                this.ambientGain.connect(audioCtx.destination);
                
                const chords = [
                    [130.81, 164.81, 196.00, 246.94], // C3, E3, G3, B3 (Cmaj7)
                    [110.00, 130.81, 164.81, 196.00], // A2, C3, E3, G3 (Am7)
                    [87.31, 130.81, 174.61, 220.00],  // F2, C3, F3, A3 (Fmaj7)
                    [98.00, 146.83, 196.00, 246.94]   // G2, D3, G3, B3 (Gmaj7)
                ];
                
                let chordIndex = 0;
                
                const playNextChord = () => {
                    if (!this.ambientPlaying) return;
                    
                    const now = audioCtx.currentTime;
                    const chord = chords[chordIndex];
                    chordIndex = (chordIndex + 1) % chords.length;
                    
                    const activeOscsForChord = [];
                    
                    chord.forEach((freq, index) => {
                        const osc = audioCtx.createOscillator();
                        const oscGain = audioCtx.createGain();
                        
                        osc.type = index === 0 ? 'sine' : 'triangle';
                        osc.frequency.setValueAtTime(freq, now);
                        osc.detune.setValueAtTime(Math.random() * 8 - 4, now);
                        
                        const filter = audioCtx.createBiquadFilter();
                        filter.type = 'lowpass';
                        filter.frequency.setValueAtTime(450, now);
                        filter.Q.setValueAtTime(1, now);
                        
                        filter.frequency.exponentialRampToValueAtTime(700, now + 4.0);
                        filter.frequency.exponentialRampToValueAtTime(300, now + 8.0);
                        
                        osc.connect(oscGain);
                        oscGain.connect(filter);
                        filter.connect(this.ambientGain);
                        
                        oscGain.gain.setValueAtTime(0, now);
                        oscGain.gain.linearRampToValueAtTime(0.2, now + 3.0);
                        oscGain.gain.setValueAtTime(0.2, now + 7.0);
                        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 10.0);
                        
                        osc.start(now);
                        osc.stop(now + 10.0);
                        
                        activeOscsForChord.push(osc);
                    });
                    
                    this.ambientOscs = this.ambientOscs.concat(activeOscsForChord);
                    
                    setTimeout(() => {
                        this.ambientOscs = this.ambientOscs.filter(o => !activeOscsForChord.includes(o));
                    }, 10500);
                };
                
                playNextChord();
                this.ambientInterval = setInterval(playNextChord, 8000);
            },
            
            stopAmbient() {
                if (!this.ambientPlaying) return;
                this.ambientPlaying = false;
                
                if (this.ambientInterval) {
                    clearInterval(this.ambientInterval);
                    this.ambientInterval = null;
                }
                
                const now = audioCtx.currentTime;
                if (this.ambientGain) {
                    this.ambientGain.gain.cancelScheduledValues(now);
                    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
                    this.ambientGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
                }
                
                setTimeout(() => {
                    this.ambientOscs.forEach(osc => {
                        try { osc.stop(); } catch(e) {}
                    });
                    this.ambientOscs = [];
                    if (this.ambientGain) {
                        this.ambientGain.disconnect();
                        this.ambientGain = null;
                    }
                }, 1600);
            }
        };

        function toggleAmbientMusic() {
            const btn = document.getElementById('ambient-toggle-btn');
            if (!btn) return;
            const playing = SoundSynth.toggleAmbient();
            if (playing) {
                btn.innerText = "🎵 Звуки космоса: Вкл";
                btn.style.color = "var(--accent-gold)";
                btn.style.borderColor = "var(--accent-gold)";
                btn.style.background = "rgba(245, 158, 11, 0.08)";
            } else {
                btn.innerText = "🎵 Звуки космоса: Выкл";
                btn.style.color = "var(--text-muted)";
                btn.style.borderColor = "rgba(255,255,255,0.1)";
                btn.style.background = "rgba(255,255,255,0.05)";
            }
        }
