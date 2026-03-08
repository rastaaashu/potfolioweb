// Sound System (Tone.js)
const SoundSystem = {
  enabled: true,
  volume: 0.3,
  initialized: false,

  async init() {
    if (this.initialized) return;
    try {
      await Tone.start();
      Tone.Destination.volume.value = Tone.gainToDb(this.volume);
      this.initialized = true;
    } catch (e) {
      // Audio context blocked until user interaction
    }
  },

  async ensureInit() {
    if (!this.initialized) await this.init();
  },

  setVolume(v) {
    this.volume = v;
    if (this.initialized) {
      Tone.Destination.volume.value = Tone.gainToDb(v);
    }
  },

  async playBoot() {
    if (!this.enabled) return;
    await this.ensureInit();
    const synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.05, decay: 0.3, sustain: 0.2, release: 0.8 }
    }).toDestination();
    synth.volume.value = -12;
    const now = Tone.now();
    synth.triggerAttackRelease('C4', '8n', now);
    synth.triggerAttackRelease('E4', '8n', now + 0.15);
    synth.triggerAttackRelease('G4', '8n', now + 0.3);
    synth.triggerAttackRelease('C5', '4n', now + 0.45);
    setTimeout(() => synth.dispose(), 3000);
  },

  async playClick() {
    if (!this.enabled) return;
    await this.ensureInit();
    const synth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.05 }
    }).toDestination();
    synth.volume.value = -20;
    synth.triggerAttackRelease('C6', '32n');
    setTimeout(() => synth.dispose(), 500);
  },

  async playNotification() {
    if (!this.enabled) return;
    await this.ensureInit();
    const synth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.15, sustain: 0.1, release: 0.3 }
    }).toDestination();
    synth.volume.value = -15;
    const now = Tone.now();
    synth.triggerAttackRelease('G5', '16n', now);
    synth.triggerAttackRelease('C6', '8n', now + 0.1);
    setTimeout(() => synth.dispose(), 1000);
  },

  async playError() {
    if (!this.enabled) return;
    await this.ensureInit();
    const synth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.01, decay: 0.1, sustain: 0.05, release: 0.2 }
    }).toDestination();
    synth.volume.value = -18;
    const now = Tone.now();
    synth.triggerAttackRelease('E3', '16n', now);
    synth.triggerAttackRelease('C3', '8n', now + 0.1);
    setTimeout(() => synth.dispose(), 1000);
  },

  async playWindowOpen() {
    if (!this.enabled) return;
    await this.ensureInit();
    const synth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.08, sustain: 0, release: 0.1 }
    }).toDestination();
    synth.volume.value = -22;
    synth.triggerAttackRelease('E5', '32n');
    setTimeout(() => synth.dispose(), 500);
  },

  async playWindowClose() {
    if (!this.enabled) return;
    await this.ensureInit();
    const synth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.08, sustain: 0, release: 0.1 }
    }).toDestination();
    synth.volume.value = -22;
    synth.triggerAttackRelease('C4', '32n');
    setTimeout(() => synth.dispose(), 500);
  },

  loadSettings() {
    const saved = localStorage.getItem('rastaman-sound');
    if (saved) {
      const s = JSON.parse(saved);
      this.enabled = s.enabled !== undefined ? s.enabled : true;
      this.volume = s.volume !== undefined ? s.volume : 0.3;
    }
  },

  saveSettings() {
    localStorage.setItem('rastaman-sound', JSON.stringify({
      enabled: this.enabled,
      volume: this.volume
    }));
  }
};

SoundSystem.loadSettings();
