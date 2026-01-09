export class AudioManager {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.initialized = false;
        this.cityAmbience = null;
        this.trainSounds = new Map();
    }

    init() {
        if (this.initialized) return;

        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = 0.5;
            this.masterGain.connect(this.audioContext.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }

    resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    // Jump sound - quick upward sweep
    playJump() {
        if (!this.initialized) return;
        this.resume();

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, this.audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.audioContext.currentTime + 0.15);

        gain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start();
        osc.stop(this.audioContext.currentTime + 0.2);
    }

    // Coin collection sound - cheerful ding
    playCoinCollect() {
        if (!this.initialized) return;
        this.resume();

        const osc1 = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(880, this.audioContext.currentTime);
        osc1.frequency.setValueAtTime(1320, this.audioContext.currentTime + 0.1);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1100, this.audioContext.currentTime);
        osc2.frequency.setValueAtTime(1650, this.audioContext.currentTime + 0.1);

        gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.masterGain);

        osc1.start();
        osc2.start();
        osc1.stop(this.audioContext.currentTime + 0.3);
        osc2.stop(this.audioContext.currentTime + 0.3);
    }

    // Train approaching sound - low rumble with horn
    playTrainApproach() {
        if (!this.initialized) return;
        this.resume();

        // Train horn - two tones
        const osc1 = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc1.type = 'sawtooth';
        osc1.frequency.value = 220;

        osc2.type = 'sawtooth';
        osc2.frequency.value = 277; // Minor third

        gain.gain.setValueAtTime(0, this.audioContext.currentTime);
        gain.gain.linearRampToValueAtTime(0.15, this.audioContext.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, this.audioContext.currentTime + 0.4);
        gain.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + 0.6);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.masterGain);

        osc1.start();
        osc2.start();
        osc1.stop(this.audioContext.currentTime + 0.6);
        osc2.stop(this.audioContext.currentTime + 0.6);
    }

    // Start continuous train rumble for a specific train
    startTrainRumble(trainId) {
        if (!this.initialized) return;
        if (this.trainSounds.has(trainId)) return;
        this.resume();

        // Create rumble using filtered noise
        const bufferSize = this.audioContext.sampleRate * 2;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 150;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start();

        this.trainSounds.set(trainId, { noise, gain, filter });
    }

    // Update train volume based on distance
    updateTrainVolume(trainId, distance, maxDistance = 50) {
        const sound = this.trainSounds.get(trainId);
        if (!sound) return;

        const volume = Math.max(0, 1 - (distance / maxDistance)) * 0.15;
        sound.gain.gain.setTargetAtTime(volume, this.audioContext.currentTime, 0.1);
    }

    // Stop train sound
    stopTrainRumble(trainId) {
        const sound = this.trainSounds.get(trainId);
        if (!sound) return;

        sound.gain.gain.setTargetAtTime(0, this.audioContext.currentTime, 0.1);
        setTimeout(() => {
            sound.noise.stop();
            this.trainSounds.delete(trainId);
        }, 200);
    }

    // City ambience - continuous background noise
    startCityAmbience() {
        if (!this.initialized || this.cityAmbience) return;
        this.resume();

        // Create layered city sounds
        const bufferSize = this.audioContext.sampleRate * 4;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        // Create brownian noise for city rumble
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5;
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        // Low pass filter for distant rumble
        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0.08;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start();

        this.cityAmbience = { noise, gain, filter };

        // Add occasional car horn
        this.startRandomCarHorns();
    }

    startRandomCarHorns() {
        if (!this.initialized) return;

        const playHorn = () => {
            if (!this.cityAmbience) return;

            // Random car horn
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            osc.type = 'square';
            osc.frequency.value = 350 + Math.random() * 150;

            gain.gain.setValueAtTime(0, this.audioContext.currentTime);
            gain.gain.linearRampToValueAtTime(0.03, this.audioContext.currentTime + 0.05);
            gain.gain.setValueAtTime(0.03, this.audioContext.currentTime + 0.15);
            gain.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + 0.2);

            osc.connect(gain);
            gain.connect(this.masterGain);

            osc.start();
            osc.stop(this.audioContext.currentTime + 0.25);

            // Schedule next horn
            if (this.cityAmbience) {
                setTimeout(playHorn, 3000 + Math.random() * 8000);
            }
        };

        setTimeout(playHorn, 2000);
    }

    stopCityAmbience() {
        if (!this.cityAmbience) return;

        this.cityAmbience.gain.gain.setTargetAtTime(0, this.audioContext.currentTime, 0.5);
        const ambience = this.cityAmbience;
        this.cityAmbience = null;

        setTimeout(() => {
            ambience.noise.stop();
        }, 1000);
    }

    // Game over sound
    playGameOver() {
        if (!this.initialized) return;
        this.resume();

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, this.audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + 0.5);

        gain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start();
        osc.stop(this.audioContext.currentTime + 0.5);
    }

    // Set master volume (0-1)
    setVolume(volume) {
        if (this.masterGain) {
            this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
        }
    }

    // Clean up all sounds
    cleanup() {
        this.stopCityAmbience();
        this.trainSounds.forEach((_, id) => this.stopTrainRumble(id));
    }
}
