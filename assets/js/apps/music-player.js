// Music Player App - Tone.js Synthesis
(function () {
  const instances = {};

  const GENRES = {
    'Lo-fi': {
      label: 'Lo-fi',
      bpm: 70,
      build(ctx) {
        const reverb = new Tone.Reverb({ decay: 3, wet: 0.5 }).toDestination();
        const chorus = new Tone.Chorus(1.5, 3.5, 0.7).connect(reverb);
        const synth = new Tone.PolySynth(Tone.FMSynth, {
          volume: -12,
          envelope: { attack: 0.1, decay: 0.3, sustain: 0.6, release: 1.2 }
        }).connect(chorus);

        const chords = [
          ['C4', 'E4', 'G4', 'B4'],
          ['A3', 'C4', 'E4', 'G4'],
          ['F3', 'A3', 'C4', 'E4'],
          ['G3', 'B3', 'D4', 'F4']
        ];

        const drums = new Tone.MembraneSynth({ volume: -18, pitchDecay: 0.05, octaves: 4, envelope: { attack: 0.01, decay: 0.4, sustain: 0, release: 0.3 } }).connect(reverb);
        const hat = new Tone.NoiseSynth({ volume: -24, envelope: { attack: 0.005, decay: 0.05, sustain: 0, release: 0.05 } }).connect(reverb);

        let step = 0;
        const loop = new Tone.Loop((time) => {
          const chordIdx = Math.floor(step / 4) % chords.length;
          if (step % 4 === 0) {
            synth.triggerAttackRelease(chords[chordIdx], '2n', time);
          }
          if (step % 4 === 0 || step % 4 === 2) {
            drums.triggerAttackRelease('C1', '8n', time);
          }
          if (step % 2 === 1) {
            hat.triggerAttackRelease('16n', time);
          }
          step++;
        }, '4n');

        ctx.disposables = [reverb, chorus, synth, drums, hat, loop];
        ctx.loop = loop;
      }
    },
    'Cyberpunk': {
      label: 'Cyberpunk',
      bpm: 130,
      build(ctx) {
        const dist = new Tone.Distortion(0.3).toDestination();
        const delay = new Tone.FeedbackDelay('8n', 0.3).connect(dist);
        const synth = new Tone.MonoSynth({
          volume: -10,
          oscillator: { type: 'sawtooth' },
          filter: { Q: 6, type: 'lowpass', rolloff: -24 },
          envelope: { attack: 0.005, decay: 0.1, sustain: 0.3, release: 0.2 },
          filterEnvelope: { attack: 0.06, decay: 0.2, sustain: 0.5, release: 0.2, baseFrequency: 200, octaves: 4 }
        }).connect(delay);

        const bass = new Tone.MonoSynth({
          volume: -8,
          oscillator: { type: 'square' },
          envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.1 },
          filterEnvelope: { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.1, baseFrequency: 80, octaves: 2 }
        }).connect(dist);

        const kick = new Tone.MembraneSynth({ volume: -6, pitchDecay: 0.08, octaves: 6, envelope: { attack: 0.005, decay: 0.3, sustain: 0, release: 0.2 } }).toDestination();

        const arpNotes = ['C4', 'Eb4', 'G4', 'Bb4', 'C5', 'Bb4', 'G4', 'Eb4'];
        const bassNotes = ['C2', 'C2', 'Eb2', 'Eb2', 'G2', 'G2', 'Bb1', 'Bb1'];
        let step = 0;

        const loop = new Tone.Loop((time) => {
          synth.triggerAttackRelease(arpNotes[step % arpNotes.length], '16n', time);
          if (step % 2 === 0) {
            bass.triggerAttackRelease(bassNotes[Math.floor(step / 2) % bassNotes.length], '8n', time);
          }
          if (step % 4 === 0) {
            kick.triggerAttackRelease('C1', '8n', time);
          }
          step++;
        }, '8n');

        ctx.disposables = [dist, delay, synth, bass, kick, loop];
        ctx.loop = loop;
      }
    },
    'Ambient': {
      label: 'Ambient',
      bpm: 55,
      build(ctx) {
        const reverb = new Tone.Reverb({ decay: 8, wet: 0.85 }).toDestination();
        const chorus = new Tone.Chorus(0.5, 5, 0.9).connect(reverb);
        const pad = new Tone.PolySynth(Tone.AMSynth, {
          volume: -14,
          harmonicity: 2,
          oscillator: { type: 'sine' },
          envelope: { attack: 2, decay: 2, sustain: 0.8, release: 4 },
          modulation: { type: 'triangle' },
          modulationEnvelope: { attack: 1, decay: 1, sustain: 0.7, release: 3 }
        }).connect(chorus);

        const chords = [
          ['C3', 'E3', 'G3', 'B3'],
          ['D3', 'F3', 'A3', 'C4'],
          ['E3', 'G3', 'B3', 'D4'],
          ['A2', 'C3', 'E3', 'G3']
        ];

        let step = 0;
        const loop = new Tone.Loop((time) => {
          pad.triggerAttackRelease(chords[step % chords.length], '1m', time);
          step++;
        }, '1m');

        ctx.disposables = [reverb, chorus, pad, loop];
        ctx.loop = loop;
      }
    },
    'Chillhop': {
      label: 'Chillhop',
      bpm: 85,
      build(ctx) {
        const reverb = new Tone.Reverb({ decay: 2.5, wet: 0.35 }).toDestination();
        const synth = new Tone.PolySynth(Tone.Synth, {
          volume: -10,
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.05, decay: 0.3, sustain: 0.4, release: 0.8 }
        }).connect(reverb);

        const bass = new Tone.MonoSynth({
          volume: -8,
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.05, decay: 0.3, sustain: 0.5, release: 0.4 },
          filterEnvelope: { attack: 0.05, decay: 0.2, sustain: 0.4, release: 0.3, baseFrequency: 100, octaves: 2.5 }
        }).connect(reverb);

        const kick = new Tone.MembraneSynth({ volume: -10, pitchDecay: 0.05, octaves: 5, envelope: { attack: 0.01, decay: 0.3, sustain: 0, release: 0.2 } }).connect(reverb);
        const hat = new Tone.NoiseSynth({ volume: -20, envelope: { attack: 0.005, decay: 0.04, sustain: 0, release: 0.04 } }).connect(reverb);

        const chords = [
          ['Eb4', 'G4', 'Bb4', 'D5'],
          ['Ab3', 'C4', 'Eb4', 'G4'],
          ['Bb3', 'D4', 'F4', 'A4'],
          ['C4', 'Eb4', 'G4', 'Bb4']
        ];
        const bassNotes = ['Eb2', 'Ab2', 'Bb2', 'C3'];

        let step = 0;
        const loop = new Tone.Loop((time) => {
          const barStep = step % 8;
          const chordIdx = Math.floor(step / 8) % chords.length;

          if (barStep === 0) {
            synth.triggerAttackRelease(chords[chordIdx], '2n', time);
          }
          if (barStep === 4) {
            synth.triggerAttackRelease(chords[chordIdx], '4n', time);
          }
          if (barStep === 0 || barStep === 3 || barStep === 6) {
            bass.triggerAttackRelease(bassNotes[chordIdx], '8n', time);
          }
          if (barStep === 0 || barStep === 4) {
            kick.triggerAttackRelease('C1', '8n', time);
          }
          if (barStep % 2 === 1) {
            hat.triggerAttackRelease('32n', time);
          }
          step++;
        }, '8n');

        ctx.disposables = [reverb, synth, bass, kick, hat, loop];
        ctx.loop = loop;
      }
    }
  };

  function createUI(bodyEl, winId) {
    bodyEl.innerHTML = `
      <div class="music-player-app">
        <canvas class="music-visualizer" id="visualizer-${winId}"></canvas>
        <div class="music-info">
          <div class="music-title" id="title-${winId}">Select a genre</div>
          <div class="music-genre" id="genre-label-${winId}">--</div>
        </div>
        <div class="music-controls">
          <button class="music-btn" id="prev-${winId}" title="Previous">&#9198;</button>
          <button class="music-btn play-btn" id="play-${winId}" title="Play">&#9654;</button>
          <button class="music-btn" id="next-${winId}" title="Next">&#9197;</button>
        </div>
        <div class="music-genres" id="genres-${winId}">
          ${Object.keys(GENRES).map(g => `<button class="genre-btn" data-genre="${g}">${g}</button>`).join('')}
        </div>
      </div>
    `;

    injectStyles();
  }

  let stylesInjected = false;
  function injectStyles() {
    if (stylesInjected) return;
    stylesInjected = true;
    const style = document.createElement('style');
    style.textContent = `
      .music-player-app {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
        color: #e0e0e0;
        font-family: inherit;
        overflow: hidden;
      }
      .music-visualizer {
        width: 100%;
        height: 120px;
        display: block;
        flex-shrink: 0;
      }
      .music-info {
        text-align: center;
        padding: 16px 12px 8px;
        flex-shrink: 0;
      }
      .music-title {
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 4px;
        color: #fff;
      }
      .music-genre {
        font-size: 13px;
        color: #9ca3af;
      }
      .music-controls {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 16px;
        padding: 16px;
        flex-shrink: 0;
      }
      .music-btn {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 2px solid rgba(255,255,255,0.2);
        background: rgba(255,255,255,0.05);
        color: #fff;
        font-size: 18px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }
      .music-btn:hover {
        background: rgba(255,255,255,0.15);
        border-color: rgba(255,255,255,0.4);
      }
      .music-btn.play-btn {
        width: 56px;
        height: 56px;
        font-size: 24px;
        border-color: var(--accent, #e91e63);
        background: rgba(233,30,99,0.15);
      }
      .music-btn.play-btn:hover {
        background: rgba(233,30,99,0.35);
      }
      .music-genres {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 16px 16px;
        justify-content: center;
        flex: 1;
        align-content: flex-start;
      }
      .genre-btn {
        padding: 8px 18px;
        border-radius: 20px;
        border: 1px solid rgba(255,255,255,0.15);
        background: rgba(255,255,255,0.06);
        color: #d1d5db;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s;
      }
      .genre-btn:hover {
        background: rgba(255,255,255,0.12);
      }
      .genre-btn.active {
        background: var(--accent, #e91e63);
        color: #fff;
        border-color: var(--accent, #e91e63);
      }
    `;
    document.head.appendChild(style);
  }

  function initInstance(bodyEl, winId) {
    createUI(bodyEl, winId);

    const ctx = {
      playing: false,
      currentGenre: null,
      genreKeys: Object.keys(GENRES),
      genreIndex: 0,
      analyser: null,
      animFrame: null,
      disposables: [],
      loop: null
    };
    instances[winId] = ctx;

    // Set up analyser
    ctx.analyser = new Tone.Analyser('waveform', 64);
    Tone.getDestination().connect(ctx.analyser);

    // Canvas visualizer
    const canvas = document.getElementById(`visualizer-${winId}`);
    const cCtx = canvas.getContext('2d');

    function resizeCanvas() {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = 120 * window.devicePixelRatio;
      canvas.style.width = rect.width + 'px';
      canvas.style.height = '120px';
      cCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }
    resizeCanvas();
    ctx._resizeCanvas = resizeCanvas;

    function drawVisualizer() {
      ctx.animFrame = requestAnimationFrame(drawVisualizer);
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      cCtx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
      cCtx.clearRect(0, 0, width, height);

      const values = ctx.analyser.getValue();
      const barCount = values.length;
      const barWidth = width / barCount - 2;

      for (let i = 0; i < barCount; i++) {
        const v = (values[i] + 1) / 2; // normalize -1..1 to 0..1
        const barH = v * height * 0.9;
        const x = i * (barWidth + 2);
        const hue = (i / barCount) * 120 + 280;
        cCtx.fillStyle = ctx.playing ? `hsla(${hue}, 70%, 60%, 0.8)` : 'rgba(255,255,255,0.1)';
        cCtx.fillRect(x, height - barH, barWidth, barH);
      }
    }
    drawVisualizer();

    // Controls
    const playBtn = document.getElementById(`play-${winId}`);
    const prevBtn = document.getElementById(`prev-${winId}`);
    const nextBtn = document.getElementById(`next-${winId}`);
    const genresEl = document.getElementById(`genres-${winId}`);

    playBtn.addEventListener('click', async () => {
      await Tone.start();
      if (!ctx.currentGenre) {
        selectGenre(ctx.genreKeys[0]);
      }
      togglePlay();
    });

    prevBtn.addEventListener('click', async () => {
      await Tone.start();
      ctx.genreIndex = (ctx.genreIndex - 1 + ctx.genreKeys.length) % ctx.genreKeys.length;
      selectGenre(ctx.genreKeys[ctx.genreIndex]);
      if (!ctx.playing) togglePlay();
    });

    nextBtn.addEventListener('click', async () => {
      await Tone.start();
      ctx.genreIndex = (ctx.genreIndex + 1) % ctx.genreKeys.length;
      selectGenre(ctx.genreKeys[ctx.genreIndex]);
      if (!ctx.playing) togglePlay();
    });

    genresEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('.genre-btn');
      if (!btn) return;
      await Tone.start();
      const genre = btn.dataset.genre;
      selectGenre(genre);
      if (!ctx.playing) togglePlay();
    });

    function selectGenre(genre) {
      // Clean up previous
      disposeAudio();

      ctx.currentGenre = genre;
      ctx.genreIndex = ctx.genreKeys.indexOf(genre);
      const genreDef = GENRES[genre];

      Tone.getTransport().bpm.value = genreDef.bpm;

      // Build audio graph
      genreDef.build(ctx);

      // UI updates
      document.getElementById(`title-${winId}`).textContent = genre + ' Beats';
      document.getElementById(`genre-label-${winId}`).textContent = genre + ' \u2022 ' + genreDef.bpm + ' BPM';

      genresEl.querySelectorAll('.genre-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.genre === genre);
      });

      // If was playing, start the new loop
      if (ctx.playing) {
        ctx.loop.start(0);
        Tone.getTransport().start();
      }
    }

    function togglePlay() {
      ctx.playing = !ctx.playing;
      playBtn.innerHTML = ctx.playing ? '&#9646;&#9646;' : '&#9654;';
      if (ctx.playing) {
        if (ctx.loop) ctx.loop.start(0);
        Tone.getTransport().start();
      } else {
        Tone.getTransport().pause();
      }
    }

    function disposeAudio() {
      if (ctx.loop) {
        ctx.loop.stop();
        ctx.loop = null;
      }
      Tone.getTransport().stop();
      Tone.getTransport().cancel();
      ctx.disposables.forEach(d => {
        try { d.dispose(); } catch (e) { /* ignore */ }
      });
      ctx.disposables = [];
    }

    ctx._disposeAudio = disposeAudio;
  }

  function destroyInstance(winId) {
    const ctx = instances[winId];
    if (!ctx) return;

    if (ctx.animFrame) cancelAnimationFrame(ctx.animFrame);
    ctx._disposeAudio();

    if (ctx.analyser) {
      try {
        Tone.getDestination().disconnect(ctx.analyser);
        ctx.analyser.dispose();
      } catch (e) { /* ignore */ }
    }

    Tone.getTransport().stop();
    Tone.getTransport().cancel();

    delete instances[winId];
  }

  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['music-player'] = {
    init: initInstance,
    destroy: destroyInstance
  };
})();
