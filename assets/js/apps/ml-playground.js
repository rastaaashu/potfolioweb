// ML Playground App - Interactive Machine Learning Demos
(function () {
  const instances = {};
  let stylesInjected = false;

  function injectStyles() {
    if (stylesInjected) return;
    stylesInjected = true;
    const style = document.createElement('style');
    style.id = 'ml-playground-styles';
    style.textContent = `
      .mlp-app {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--bg-primary, #0f0f1a);
        color: var(--text-primary, #e0e0e0);
        font-family: var(--font-sans, 'Inter', sans-serif);
        overflow: hidden;
      }
      .mlp-tabs {
        display: flex;
        gap: 2px;
        padding: 6px 8px 0;
        background: var(--bg-secondary, #1a1a2e);
        border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
        flex-shrink: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .mlp-tabs::-webkit-scrollbar { display: none; }
      .mlp-tab {
        padding: 8px 14px;
        font-size: 12px;
        font-weight: 500;
        color: var(--text-secondary, #8888aa);
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        cursor: pointer;
        transition: all 0.2s ease;
        white-space: nowrap;
        font-family: var(--font-sans, 'Inter', sans-serif);
      }
      .mlp-tab:hover {
        color: var(--text-primary, #e0e0e0);
        background: rgba(255,255,255,0.03);
      }
      .mlp-tab.active {
        color: var(--accent-primary, #00d4ff);
        border-bottom-color: var(--accent-primary, #00d4ff);
        background: rgba(0, 212, 255, 0.05);
      }
      .mlp-content {
        flex: 1;
        overflow: auto;
        padding: 16px;
        position: relative;
      }
      .mlp-panel { display: none; height: 100%; }
      .mlp-panel.active { display: flex; flex-direction: column; }

      /* Shared controls */
      .mlp-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
        align-items: center;
        flex-shrink: 0;
      }
      .mlp-btn {
        padding: 6px 14px;
        border-radius: var(--radius-md, 6px);
        border: 1px solid var(--border, rgba(255,255,255,0.12));
        background: rgba(255,255,255,0.06);
        color: var(--text-primary, #e0e0e0);
        font-size: 12px;
        cursor: pointer;
        transition: all 0.2s;
        font-family: var(--font-sans, 'Inter', sans-serif);
      }
      .mlp-btn:hover { background: rgba(255,255,255,0.12); }
      .mlp-btn.primary {
        background: var(--accent-primary, #00d4ff);
        color: #000;
        border-color: var(--accent-primary, #00d4ff);
        font-weight: 600;
      }
      .mlp-btn.primary:hover { opacity: 0.85; }
      .mlp-btn.accent2 {
        background: var(--accent-secondary, #e91e63);
        color: #fff;
        border-color: var(--accent-secondary, #e91e63);
      }
      .mlp-label {
        font-size: 11px;
        color: var(--text-secondary, #8888aa);
        font-family: var(--font-mono, 'Fira Code', monospace);
      }
      .mlp-select, .mlp-input {
        padding: 5px 10px;
        border-radius: var(--radius-md, 6px);
        border: 1px solid var(--border, rgba(255,255,255,0.12));
        background: rgba(255,255,255,0.06);
        color: var(--text-primary, #e0e0e0);
        font-size: 12px;
        font-family: var(--font-mono, 'Fira Code', monospace);
        outline: none;
      }
      .mlp-select:focus, .mlp-input:focus {
        border-color: var(--accent-primary, #00d4ff);
      }
      .mlp-canvas-wrap {
        flex: 1;
        position: relative;
        border-radius: var(--radius-md, 6px);
        overflow: hidden;
        border: 1px solid var(--border, rgba(255,255,255,0.08));
        background: rgba(0,0,0,0.3);
        min-height: 200px;
      }
      .mlp-canvas-wrap canvas {
        display: block;
        width: 100%;
        height: 100%;
      }

      /* Confidence bars */
      .mlp-results {
        margin-top: 12px;
        flex-shrink: 0;
      }
      .mlp-result-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 6px;
      }
      .mlp-result-label {
        font-size: 12px;
        font-family: var(--font-mono, 'Fira Code', monospace);
        color: var(--text-primary, #e0e0e0);
        min-width: 100px;
        text-align: right;
      }
      .mlp-bar-track {
        flex: 1;
        height: 20px;
        background: rgba(255,255,255,0.06);
        border-radius: 10px;
        overflow: hidden;
        position: relative;
      }
      .mlp-bar-fill {
        height: 100%;
        border-radius: 10px;
        transition: width 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        position: relative;
        min-width: 0;
      }
      .mlp-bar-fill.grad1 {
        background: linear-gradient(90deg, var(--accent-primary, #00d4ff), var(--accent-secondary, #e91e63));
      }
      .mlp-bar-fill.grad2 {
        background: linear-gradient(90deg, var(--accent-secondary, #e91e63), var(--accent-tertiary, #ff6b35));
      }
      .mlp-bar-fill.grad3 {
        background: linear-gradient(90deg, #7c3aed, var(--accent-primary, #00d4ff));
      }
      .mlp-bar-pct {
        font-size: 11px;
        font-family: var(--font-mono, 'Fira Code', monospace);
        color: var(--text-secondary, #8888aa);
        min-width: 42px;
      }

      /* Sentiment */
      .mlp-textarea {
        width: 100%;
        min-height: 80px;
        padding: 10px;
        border-radius: var(--radius-md, 6px);
        border: 1px solid var(--border, rgba(255,255,255,0.12));
        background: rgba(255,255,255,0.04);
        color: var(--text-primary, #e0e0e0);
        font-size: 13px;
        font-family: var(--font-sans, 'Inter', sans-serif);
        resize: vertical;
        outline: none;
        transition: border-color 0.2s;
      }
      .mlp-textarea:focus {
        border-color: var(--accent-primary, #00d4ff);
      }
      .mlp-sentiment-face {
        font-size: 48px;
        text-align: center;
        margin: 10px 0;
        transition: transform 0.3s;
      }
      .mlp-sentiment-score {
        text-align: center;
        font-size: 28px;
        font-weight: 700;
        font-family: var(--font-mono, 'Fira Code', monospace);
        margin: 4px 0 12px;
      }

      /* Neural Network */
      .mlp-nn-info {
        font-size: 11px;
        color: var(--text-secondary, #8888aa);
        font-family: var(--font-mono, 'Fira Code', monospace);
        text-align: center;
        margin-top: 6px;
      }

      /* Drawing canvas */
      .mlp-draw-area {
        position: relative;
        border-radius: var(--radius-md, 6px);
        border: 1px solid var(--border, rgba(255,255,255,0.12));
        background: #111;
        cursor: crosshair;
        touch-action: none;
      }

      /* K-Means legend */
      .mlp-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 8px;
        flex-shrink: 0;
      }
      .mlp-legend-item {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        font-family: var(--font-mono, 'Fira Code', monospace);
        color: var(--text-secondary, #8888aa);
      }
      .mlp-legend-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
      }

      /* Slider */
      .mlp-range {
        accent-color: var(--accent-primary, #00d4ff);
        width: 100px;
      }

      /* Glow animation keyframes */
      @keyframes mlp-pulse {
        0%, 100% { opacity: 0.6; }
        50% { opacity: 1; }
      }
      @keyframes mlp-flow {
        0% { stroke-dashoffset: 20; }
        100% { stroke-dashoffset: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  // ─── Positive / Negative word lists for sentiment ───
  const POSITIVE_WORDS = [
    'good','great','excellent','amazing','wonderful','fantastic','awesome','love',
    'happy','joy','beautiful','best','brilliant','outstanding','superb','perfect',
    'delightful','pleasant','nice','incredible','remarkable','impressive','magnificent',
    'terrific','marvelous','exceptional','splendid','fabulous','glorious','like',
    'enjoy','cheerful','glad','pleased','satisfied','excited','thrilled','optimistic',
    'graceful','elegant','charming','pretty','clever','smart','genius','talented',
    'creative','innovative','success','win','winning','triumph','achieve','accomplish',
    'recommend','positive','bright','radiant','vibrant','powerful','strong','reliable',
    'efficient','productive','helpful','friendly','kind','warm','generous','gentle'
  ];
  const NEGATIVE_WORDS = [
    'bad','terrible','horrible','awful','worst','hate','ugly','boring','poor','sad',
    'angry','annoying','disgusting','dreadful','pathetic','miserable','disappointing',
    'unpleasant','mediocre','inferior','lousy','nasty','toxic','rude','cruel',
    'painful','tragic','horrific','appalling','atrocious','abysmal','useless',
    'fail','failure','broken','waste','weak','slow','stupid','dumb','incompetent',
    'frustrating','irritating','confusing','complicated','difficult','problem',
    'error','bug','crash','damage','destroy','ruin','suffer','regret','depressing',
    'gloomy','bleak','hopeless','worthless','meaningless','negative','dark','harsh'
  ];

  // ─── Image classes for simulated classifier ───
  const IMAGE_CLASSES = [
    'Circle','Square','Triangle','Star','Heart','Arrow','Spiral','Line',
    'Cross','Diamond','Wave','Zigzag','Dot pattern','Rectangle','Oval',
    'Crescent','Pentagon','Hexagon','Smiley face','House','Tree','Cat',
    'Dog','Car','Bird','Fish','Flower','Sun','Cloud','Mountain'
  ];

  // ─── K-Means cluster colors ───
  const CLUSTER_COLORS = [
    '#00d4ff','#e91e63','#4caf50','#ff9800','#9c27b0',
    '#ffeb3b','#00bcd4','#ff5722','#8bc34a','#3f51b5'
  ];

  /* ==========================================
     TAB 1: Neural Network Visualizer
     ========================================== */
  function initNeuralNet(container, winId, state) {
    container.innerHTML = `
      <div class="mlp-controls">
        <span class="mlp-label">Layers:</span>
        <input type="text" class="mlp-input" id="mlp-nn-layers-${winId}" value="4,6,6,3" style="width:120px" title="Comma-separated layer sizes">
        <button class="mlp-btn primary" id="mlp-nn-apply-${winId}">Apply</button>
        <button class="mlp-btn" id="mlp-nn-pulse-${winId}">Send Data</button>
        <span class="mlp-label" style="margin-left:auto" id="mlp-nn-status-${winId}">Ready</span>
      </div>
      <div class="mlp-canvas-wrap">
        <canvas id="mlp-nn-canvas-${winId}"></canvas>
      </div>
      <div class="mlp-nn-info" id="mlp-nn-info-${winId}">Click "Send Data" to visualize forward propagation</div>
    `;

    const canvas = document.getElementById(`mlp-nn-canvas-${winId}`);
    const ctx = canvas.getContext('2d');
    let layers = [4, 6, 6, 3];
    let particles = [];
    let animFrame = null;
    let nodePositions = []; // [[{x,y,activation},...],...]

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
      ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
      computePositions();
    }

    function computePositions() {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      const padX = 60;
      const padY = 30;
      nodePositions = [];
      const maxNodes = Math.max(...layers);
      for (let l = 0; l < layers.length; l++) {
        const x = padX + (l / (layers.length - 1)) * (w - padX * 2);
        const nodesInLayer = layers[l];
        const layerArr = [];
        for (let n = 0; n < nodesInLayer; n++) {
          const y = padY + ((n + 0.5) / nodesInLayer) * (h - padY * 2);
          layerArr.push({ x, y, activation: 0 });
        }
        nodePositions.push(layerArr);
      }
    }

    function sendData() {
      // Activate input layer
      nodePositions[0].forEach(n => { n.activation = Math.random(); });
      // Create particles flowing through layers
      for (let l = 0; l < layers.length - 1; l++) {
        const srcLayer = nodePositions[l];
        const dstLayer = nodePositions[l + 1];
        for (let s = 0; s < srcLayer.length; s++) {
          for (let d = 0; d < dstLayer.length; d++) {
            if (Math.random() < 0.5) continue; // only some connections fire
            const delay = l * 400 + Math.random() * 200;
            particles.push({
              sx: srcLayer[s].x, sy: srcLayer[s].y,
              dx: dstLayer[d].x, dy: dstLayer[d].y,
              t: 0, delay, speed: 0.015 + Math.random() * 0.01,
              srcLayer: l, dstNode: d,
              val: srcLayer[s].activation
            });
          }
        }
      }
      document.getElementById(`mlp-nn-status-${winId}`).textContent = 'Propagating...';
      setTimeout(() => {
        const el = document.getElementById(`mlp-nn-status-${winId}`);
        if (el) el.textContent = 'Ready';
      }, layers.length * 500 + 800);
    }

    function draw() {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      ctx.clearRect(0, 0, w, h);

      // Draw connections
      for (let l = 0; l < nodePositions.length - 1; l++) {
        for (let s = 0; s < nodePositions[l].length; s++) {
          for (let d = 0; d < nodePositions[l + 1].length; d++) {
            const src = nodePositions[l][s];
            const dst = nodePositions[l + 1][d];
            const avgAct = (src.activation + dst.activation) / 2;
            ctx.beginPath();
            ctx.moveTo(src.x, src.y);
            ctx.lineTo(dst.x, dst.y);
            ctx.strokeStyle = `rgba(0, 212, 255, ${0.04 + avgAct * 0.15})`;
            ctx.lineWidth = 0.5 + avgAct * 1.5;
            ctx.stroke();
          }
        }
      }

      // Draw particles
      const alive = [];
      for (const p of particles) {
        if (p.delay > 0) { p.delay -= 16; alive.push(p); continue; }
        p.t += p.speed;
        if (p.t >= 1) {
          // Activate destination node
          const dstNode = nodePositions[p.srcLayer + 1][p.dstNode];
          dstNode.activation = Math.min(1, dstNode.activation + p.val * 0.3);
          continue;
        }
        alive.push(p);
        const x = p.sx + (p.dx - p.sx) * p.t;
        const y = p.sy + (p.dy - p.sy) * p.t;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 6);
        glow.addColorStop(0, `rgba(0, 212, 255, ${0.9 * p.val})`);
        glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.8 * p.val})`;
        ctx.fill();
      }
      particles = alive;

      // Draw nodes
      const layerLabels = ['Input', ...layers.slice(1, -1).map((_, i) => `Hidden ${i + 1}`), 'Output'];
      for (let l = 0; l < nodePositions.length; l++) {
        for (const node of nodePositions[l]) {
          // Glow
          if (node.activation > 0.1) {
            const glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 18);
            glow.addColorStop(0, `rgba(0, 212, 255, ${node.activation * 0.3})`);
            glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
            ctx.beginPath();
            ctx.arc(node.x, node.y, 18, 0, Math.PI * 2);
            ctx.fillStyle = glow;
            ctx.fill();
          }
          // Node circle
          ctx.beginPath();
          ctx.arc(node.x, node.y, 10, 0, Math.PI * 2);
          const brightness = 0.15 + node.activation * 0.85;
          ctx.fillStyle = `rgba(0, 212, 255, ${brightness})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255, ${0.3 + node.activation * 0.4})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          // Decay activation
          node.activation *= 0.995;
        }
        // Layer label
        if (nodePositions[l].length > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(layerLabels[l] || `Layer ${l}`, nodePositions[l][0].x, 16);
        }
      }

      animFrame = requestAnimationFrame(draw);
    }

    resize();
    const resizeObs = new ResizeObserver(() => resize());
    resizeObs.observe(canvas.parentElement);

    document.getElementById(`mlp-nn-apply-${winId}`).addEventListener('click', () => {
      const val = document.getElementById(`mlp-nn-layers-${winId}`).value;
      const parsed = val.split(',').map(s => parseInt(s.trim())).filter(n => n > 0 && n <= 12);
      if (parsed.length >= 2) {
        layers = parsed;
        particles = [];
        computePositions();
      }
    });
    document.getElementById(`mlp-nn-pulse-${winId}`).addEventListener('click', sendData);

    animFrame = requestAnimationFrame(draw);

    state.nnCleanup = () => {
      cancelAnimationFrame(animFrame);
      resizeObs.disconnect();
    };
  }

  /* ==========================================
     TAB 2: Sentiment Analyzer
     ========================================== */
  function initSentiment(container, winId, state) {
    container.innerHTML = `
      <textarea class="mlp-textarea" id="mlp-sa-text-${winId}" placeholder="Type or paste text here to analyze sentiment...">This project is absolutely amazing and I love working on machine learning demos!</textarea>
      <div class="mlp-controls" style="margin-top:10px">
        <button class="mlp-btn primary" id="mlp-sa-analyze-${winId}">Analyze Sentiment</button>
        <button class="mlp-btn" id="mlp-sa-clear-${winId}">Clear</button>
      </div>
      <div id="mlp-sa-output-${winId}"></div>
    `;

    function analyze() {
      const text = document.getElementById(`mlp-sa-text-${winId}`).value.toLowerCase();
      const words = text.split(/\W+/).filter(w => w.length > 1);
      if (words.length === 0) return;

      let posCount = 0, negCount = 0;
      const posFound = [], negFound = [];
      for (const w of words) {
        if (POSITIVE_WORDS.includes(w)) { posCount++; posFound.push(w); }
        if (NEGATIVE_WORDS.includes(w)) { negCount++; negFound.push(w); }
      }

      const total = posCount + negCount || 1;
      const posRatio = posCount / total;
      const negRatio = negCount / total;
      // Score from -1 (negative) to +1 (positive)
      const score = (posCount - negCount) / Math.max(total, 1);
      const normalizedScore = Math.max(-1, Math.min(1, score));
      const displayPct = Math.round((normalizedScore + 1) / 2 * 100);

      let label, face, color;
      if (normalizedScore > 0.3) { label = 'Positive'; face = '\u{1F60A}'; color = '#4caf50'; }
      else if (normalizedScore > 0.05) { label = 'Slightly Positive'; face = '\u{1F642}'; color = '#8bc34a'; }
      else if (normalizedScore > -0.05) { label = 'Neutral'; face = '\u{1F610}'; color = '#ff9800'; }
      else if (normalizedScore > -0.3) { label = 'Slightly Negative'; face = '\u{1F615}'; color = '#ff5722'; }
      else { label = 'Negative'; face = '\u{2639}\u{FE0F}'; color = '#f44336'; }

      const posWidth = Math.round(posRatio * 100);
      const negWidth = Math.round(negRatio * 100);
      const neutralWidth = Math.max(0, 100 - posWidth - negWidth);

      const out = document.getElementById(`mlp-sa-output-${winId}`);
      out.innerHTML = `
        <div class="mlp-sentiment-face">${face}</div>
        <div class="mlp-sentiment-score" style="color:${color}">${label}</div>
        <div class="mlp-results">
          <div class="mlp-result-row">
            <span class="mlp-result-label" style="color:#4caf50">Positive</span>
            <div class="mlp-bar-track">
              <div class="mlp-bar-fill" style="width:0%;background:#4caf50" data-target="${posWidth}"></div>
            </div>
            <span class="mlp-bar-pct">${posWidth}%</span>
          </div>
          <div class="mlp-result-row">
            <span class="mlp-result-label" style="color:#ff9800">Neutral</span>
            <div class="mlp-bar-track">
              <div class="mlp-bar-fill" style="width:0%;background:#ff9800" data-target="${neutralWidth}"></div>
            </div>
            <span class="mlp-bar-pct">${neutralWidth}%</span>
          </div>
          <div class="mlp-result-row">
            <span class="mlp-result-label" style="color:#f44336">Negative</span>
            <div class="mlp-bar-track">
              <div class="mlp-bar-fill" style="width:0%;background:#f44336" data-target="${negWidth}"></div>
            </div>
            <span class="mlp-bar-pct">${negWidth}%</span>
          </div>
        </div>
        <div style="margin-top:12px;">
          <div class="mlp-label" style="margin-bottom:4px">Confidence: <strong style="color:var(--accent-primary,#00d4ff)">${Math.round(Math.abs(normalizedScore) * 100)}%</strong> &nbsp;|&nbsp; Words analyzed: ${words.length}</div>
          ${posFound.length ? `<div class="mlp-label" style="color:#4caf50">Positive words: ${[...new Set(posFound)].join(', ')}</div>` : ''}
          ${negFound.length ? `<div class="mlp-label" style="color:#f44336;margin-top:2px">Negative words: ${[...new Set(negFound)].join(', ')}</div>` : ''}
        </div>
      `;

      // Animate bars
      requestAnimationFrame(() => {
        setTimeout(() => {
          out.querySelectorAll('.mlp-bar-fill').forEach(bar => {
            bar.style.transition = 'width 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            bar.style.width = bar.dataset.target + '%';
          });
        }, 50);
      });
    }

    document.getElementById(`mlp-sa-analyze-${winId}`).addEventListener('click', analyze);
    document.getElementById(`mlp-sa-clear-${winId}`).addEventListener('click', () => {
      document.getElementById(`mlp-sa-text-${winId}`).value = '';
      document.getElementById(`mlp-sa-output-${winId}`).innerHTML = '';
    });

    // Auto-analyze the default text
    setTimeout(analyze, 300);
  }

  /* ==========================================
     TAB 3: Image Classifier
     ========================================== */
  function initImageClassifier(container, winId, state) {
    container.innerHTML = `
      <div class="mlp-controls">
        <button class="mlp-btn primary" id="mlp-ic-classify-${winId}">Classify Drawing</button>
        <button class="mlp-btn" id="mlp-ic-clear-${winId}">Clear Canvas</button>
        <span class="mlp-label" style="margin-left:auto">Draw something, then classify!</span>
      </div>
      <div style="display:flex;gap:14px;flex:1;min-height:0;">
        <div style="flex:1;display:flex;flex-direction:column;">
          <canvas id="mlp-ic-canvas-${winId}" class="mlp-draw-area" width="280" height="280" style="width:100%;max-width:280px;aspect-ratio:1;align-self:center;"></canvas>
        </div>
        <div style="flex:1.2;display:flex;flex-direction:column;">
          <div class="mlp-label" style="margin-bottom:6px">Top-5 Predictions (simulated MobileNet)</div>
          <div id="mlp-ic-results-${winId}" class="mlp-results" style="flex:1"></div>
        </div>
      </div>
    `;

    const canvas = document.getElementById(`mlp-ic-canvas-${winId}`);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, 280, 280);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 8;

    let drawing = false;
    let lastX = 0, lastY = 0;

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return [(clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY];
    }

    canvas.addEventListener('mousedown', (e) => { drawing = true; [lastX, lastY] = getPos(e); });
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); drawing = true; [lastX, lastY] = getPos(e); });
    const moveHandler = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const [x, y] = getPos(e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      lastX = x; lastY = y;
    };
    canvas.addEventListener('mousemove', moveHandler);
    canvas.addEventListener('touchmove', moveHandler);
    const stopDraw = () => { drawing = false; };
    canvas.addEventListener('mouseup', stopDraw);
    canvas.addEventListener('mouseleave', stopDraw);
    canvas.addEventListener('touchend', stopDraw);

    function classify() {
      // Analyze the canvas to generate simulated predictions
      const imgData = ctx.getImageData(0, 0, 280, 280);
      const pixels = imgData.data;
      let whiteCount = 0;
      let totalBrightness = 0;
      let xSum = 0, ySum = 0, count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
        totalBrightness += brightness;
        if (brightness > 50) {
          whiteCount++;
          const px = (i / 4) % 280;
          const py = Math.floor((i / 4) / 280);
          xSum += px;
          ySum += py;
          count++;
        }
      }

      // Use pixel analysis as seed for "predictions"
      const seed = whiteCount * 7 + Math.floor(totalBrightness / 1000);
      const shuffled = [...IMAGE_CLASSES].sort(() => Math.sin(seed * Math.random()) - 0.5);
      const top5 = shuffled.slice(0, 5);

      // Generate confidence scores that sum roughly to ~95%
      let scores = [
        0.35 + Math.random() * 0.30,
        0.12 + Math.random() * 0.15,
        0.05 + Math.random() * 0.10,
        0.03 + Math.random() * 0.06,
        0.01 + Math.random() * 0.04
      ];
      const sum = scores.reduce((a, b) => a + b, 0);
      scores = scores.map(s => s / sum);
      scores.sort((a, b) => b - a);

      const gradClasses = ['grad1', 'grad2', 'grad3', 'grad1', 'grad2'];
      const resultsEl = document.getElementById(`mlp-ic-results-${winId}`);
      resultsEl.innerHTML = top5.map((cls, i) => `
        <div class="mlp-result-row">
          <span class="mlp-result-label">${cls}</span>
          <div class="mlp-bar-track">
            <div class="mlp-bar-fill ${gradClasses[i]}" style="width:0%" data-target="${Math.round(scores[i] * 100)}"></div>
          </div>
          <span class="mlp-bar-pct">${(scores[i] * 100).toFixed(1)}%</span>
        </div>
      `).join('');

      requestAnimationFrame(() => {
        setTimeout(() => {
          resultsEl.querySelectorAll('.mlp-bar-fill').forEach(bar => {
            bar.style.transition = 'width 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            bar.style.width = bar.dataset.target + '%';
          });
        }, 50);
      });
    }

    document.getElementById(`mlp-ic-classify-${winId}`).addEventListener('click', classify);
    document.getElementById(`mlp-ic-clear-${winId}`).addEventListener('click', () => {
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, 280, 280);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 8;
      document.getElementById(`mlp-ic-results-${winId}`).innerHTML =
        '<div class="mlp-label" style="padding:20px;text-align:center;opacity:0.5">Draw something and click Classify</div>';
    });
  }

  /* ==========================================
     TAB 4: Linear Regression
     ========================================== */
  function initLinearRegression(container, winId, state) {
    container.innerHTML = `
      <div class="mlp-controls">
        <button class="mlp-btn primary" id="mlp-lr-random-${winId}">Random Points</button>
        <button class="mlp-btn" id="mlp-lr-clear-${winId}">Clear</button>
        <span class="mlp-label" style="margin-left:8px" id="mlp-lr-eq-${winId}">Click on canvas to add points</span>
        <span class="mlp-label" style="margin-left:auto" id="mlp-lr-stats-${winId}"></span>
      </div>
      <div class="mlp-canvas-wrap">
        <canvas id="mlp-lr-canvas-${winId}"></canvas>
      </div>
    `;

    const canvas = document.getElementById(`mlp-lr-canvas-${winId}`);
    const ctx = canvas.getContext('2d');
    let points = [];

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
      ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
      draw();
    }

    function leastSquares() {
      const n = points.length;
      if (n < 2) return null;
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (const p of points) {
        sx += p.x; sy += p.y;
        sxx += p.x * p.x; sxy += p.x * p.y;
      }
      const denom = n * sxx - sx * sx;
      if (Math.abs(denom) < 1e-10) return null;
      const m = (n * sxy - sx * sy) / denom;
      const b = (sy - m * sx) / n;

      // R-squared
      const yMean = sy / n;
      let ssTot = 0, ssRes = 0;
      for (const p of points) {
        ssTot += (p.y - yMean) ** 2;
        ssRes += (p.y - (m * p.x + b)) ** 2;
      }
      const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
      return { m, b, r2 };
    }

    function draw() {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      ctx.clearRect(0, 0, w, h);

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Regression line
      const reg = leastSquares();
      if (reg) {
        const y0 = reg.m * 0 + reg.b;
        const y1 = reg.m * w + reg.b;

        // Glow effect
        ctx.save();
        ctx.shadowColor = 'rgba(0, 212, 255, 0.5)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.lineTo(w, y1);
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Residual lines
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(233, 30, 99, 0.3)';
        ctx.lineWidth = 1;
        for (const p of points) {
          const predY = reg.m * p.x + reg.b;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, predY);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        const eqEl = document.getElementById(`mlp-lr-eq-${winId}`);
        if (eqEl) eqEl.textContent = `y = ${reg.m.toFixed(2)}x + ${reg.b.toFixed(1)}`;
        const statsEl = document.getElementById(`mlp-lr-stats-${winId}`);
        if (statsEl) statsEl.textContent = `R\u00B2 = ${reg.r2.toFixed(4)}  |  n = ${points.length}`;
      }

      // Points
      for (const p of points) {
        // Outer glow
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
        glow.addColorStop(0, 'rgba(233, 30, 99, 0.3)');
        glow.addColorStop(1, 'rgba(233, 30, 99, 0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
        // Point
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#e91e63';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function addPoint(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = (canvas.width / (window.devicePixelRatio || 1)) / rect.width;
      const scaleY = (canvas.height / (window.devicePixelRatio || 1)) / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      points.push({ x, y });
      draw();
    }

    function generateRandom() {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      points = [];
      const m = (Math.random() - 0.5) * 2;
      const b = h * 0.3 + Math.random() * h * 0.4;
      const noise = 30 + Math.random() * 40;
      const count = 20 + Math.floor(Math.random() * 20);
      for (let i = 0; i < count; i++) {
        const x = 20 + Math.random() * (w - 40);
        const y = m * x + b + (Math.random() - 0.5) * noise * 2;
        points.push({ x, y: Math.max(10, Math.min(h - 10, y)) });
      }
      draw();
    }

    resize();
    const resizeObs = new ResizeObserver(() => resize());
    resizeObs.observe(canvas.parentElement);

    canvas.addEventListener('click', addPoint);
    document.getElementById(`mlp-lr-random-${winId}`).addEventListener('click', generateRandom);
    document.getElementById(`mlp-lr-clear-${winId}`).addEventListener('click', () => {
      points = [];
      const eqEl = document.getElementById(`mlp-lr-eq-${winId}`);
      if (eqEl) eqEl.textContent = 'Click on canvas to add points';
      const statsEl = document.getElementById(`mlp-lr-stats-${winId}`);
      if (statsEl) statsEl.textContent = '';
      draw();
    });

    // Start with random data
    setTimeout(generateRandom, 200);

    state.lrCleanup = () => { resizeObs.disconnect(); };
  }

  /* ==========================================
     TAB 5: K-Means Clustering
     ========================================== */
  function initKMeans(container, winId, state) {
    container.innerHTML = `
      <div class="mlp-controls">
        <span class="mlp-label">K:</span>
        <input type="range" class="mlp-range" id="mlp-km-k-${winId}" min="2" max="8" value="3">
        <span class="mlp-label" id="mlp-km-k-val-${winId}">3</span>
        <span class="mlp-label" style="margin-left:8px">Points:</span>
        <input type="range" class="mlp-range" id="mlp-km-n-${winId}" min="30" max="300" value="120" step="10">
        <span class="mlp-label" id="mlp-km-n-val-${winId}">120</span>
        <button class="mlp-btn primary" id="mlp-km-gen-${winId}">Generate</button>
        <button class="mlp-btn accent2" id="mlp-km-step-${winId}">Step</button>
        <button class="mlp-btn" id="mlp-km-run-${winId}">Auto Run</button>
        <button class="mlp-btn" id="mlp-km-reset-${winId}">Reset</button>
        <span class="mlp-label" style="margin-left:auto" id="mlp-km-status-${winId}">Iteration: 0</span>
      </div>
      <div class="mlp-canvas-wrap">
        <canvas id="mlp-km-canvas-${winId}"></canvas>
      </div>
      <div class="mlp-legend" id="mlp-km-legend-${winId}"></div>
    `;

    const canvas = document.getElementById(`mlp-km-canvas-${winId}`);
    const ctx = canvas.getContext('2d');
    let dataPoints = [];
    let centroids = [];
    let assignments = [];
    let k = 3;
    let iteration = 0;
    let autoInterval = null;
    let converged = false;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
      ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
      draw();
    }

    function generate() {
      stopAuto();
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      k = parseInt(document.getElementById(`mlp-km-k-${winId}`).value);
      const n = parseInt(document.getElementById(`mlp-km-n-${winId}`).value);
      iteration = 0;
      converged = false;

      // Generate clustered data (natural clusters for nice visualization)
      dataPoints = [];
      const clusterCenters = [];
      for (let i = 0; i < k; i++) {
        clusterCenters.push({
          x: 60 + Math.random() * (w - 120),
          y: 60 + Math.random() * (h - 120)
        });
      }
      const perCluster = Math.ceil(n / k);
      for (let c = 0; c < k; c++) {
        const spread = 30 + Math.random() * 50;
        for (let i = 0; i < perCluster; i++) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * spread;
          dataPoints.push({
            x: clusterCenters[c].x + Math.cos(angle) * r,
            y: clusterCenters[c].y + Math.sin(angle) * r
          });
        }
      }

      // Initialize centroids randomly from data points
      const shuffled = [...dataPoints].sort(() => Math.random() - 0.5);
      centroids = shuffled.slice(0, k).map(p => ({ x: p.x, y: p.y }));
      assignments = new Array(dataPoints.length).fill(-1);

      updateLegend();
      updateStatus();
      draw();
    }

    function step() {
      if (converged || dataPoints.length === 0 || centroids.length === 0) return;

      // Assign points to nearest centroid
      let changed = false;
      for (let i = 0; i < dataPoints.length; i++) {
        let minDist = Infinity;
        let nearest = 0;
        for (let c = 0; c < centroids.length; c++) {
          const dx = dataPoints[i].x - centroids[c].x;
          const dy = dataPoints[i].y - centroids[c].y;
          const dist = dx * dx + dy * dy;
          if (dist < minDist) { minDist = dist; nearest = c; }
        }
        if (assignments[i] !== nearest) { changed = true; }
        assignments[i] = nearest;
      }

      // Update centroids
      for (let c = 0; c < centroids.length; c++) {
        let sx = 0, sy = 0, count = 0;
        for (let i = 0; i < dataPoints.length; i++) {
          if (assignments[i] === c) {
            sx += dataPoints[i].x;
            sy += dataPoints[i].y;
            count++;
          }
        }
        if (count > 0) {
          centroids[c].x = sx / count;
          centroids[c].y = sy / count;
        }
      }

      iteration++;
      if (!changed) {
        converged = true;
        stopAuto();
      }
      updateStatus();
      draw();
    }

    function autoRun() {
      if (autoInterval) { stopAuto(); return; }
      autoInterval = setInterval(() => {
        step();
        if (converged) stopAuto();
      }, 400);
      const btn = document.getElementById(`mlp-km-run-${winId}`);
      if (btn) btn.textContent = 'Stop';
    }

    function stopAuto() {
      if (autoInterval) { clearInterval(autoInterval); autoInterval = null; }
      const btn = document.getElementById(`mlp-km-run-${winId}`);
      if (btn) btn.textContent = 'Auto Run';
    }

    function resetCentroids() {
      stopAuto();
      converged = false;
      iteration = 0;
      const shuffled = [...dataPoints].sort(() => Math.random() - 0.5);
      centroids = shuffled.slice(0, k).map(p => ({ x: p.x, y: p.y }));
      assignments = new Array(dataPoints.length).fill(-1);
      updateStatus();
      draw();
    }

    function updateStatus() {
      const el = document.getElementById(`mlp-km-status-${winId}`);
      if (el) el.textContent = `Iteration: ${iteration}${converged ? ' (converged)' : ''}`;
    }

    function updateLegend() {
      const el = document.getElementById(`mlp-km-legend-${winId}`);
      if (!el) return;
      el.innerHTML = centroids.map((_, i) =>
        `<div class="mlp-legend-item"><div class="mlp-legend-dot" style="background:${CLUSTER_COLORS[i % CLUSTER_COLORS.length]}"></div>Cluster ${i + 1}</div>`
      ).join('') + `<div class="mlp-legend-item" style="margin-left:auto">\u2726 = centroid</div>`;
    }

    function draw() {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      ctx.clearRect(0, 0, w, h);

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Draw Voronoi-like background regions (subtle)
      if (centroids.length > 0 && assignments.some(a => a >= 0)) {
        for (let c = 0; c < centroids.length; c++) {
          const clusterPts = dataPoints.filter((_, i) => assignments[i] === c);
          if (clusterPts.length < 3) continue;
          const color = CLUSTER_COLORS[c % CLUSTER_COLORS.length];
          ctx.fillStyle = color.replace(')', ',0.04)').replace('rgb', 'rgba').replace('#', '');
          // Approximate cluster region with a convex-ish shape
          const cx = centroids[c].x;
          const cy = centroids[c].y;
          // Sort points by angle from centroid
          const sorted = clusterPts.map(p => ({
            ...p,
            angle: Math.atan2(p.y - cy, p.x - cx)
          })).sort((a, b) => a.angle - b.angle);
          ctx.beginPath();
          ctx.moveTo(sorted[0].x, sorted[0].y);
          for (let i = 1; i < sorted.length; i++) {
            ctx.lineTo(sorted[i].x, sorted[i].y);
          }
          ctx.closePath();
          // Use a hex-to-rgba conversion for fill
          const r = parseInt(color.slice(1, 3), 16) || 0;
          const g = parseInt(color.slice(3, 5), 16) || 0;
          const b2 = parseInt(color.slice(5, 7), 16) || 0;
          ctx.fillStyle = `rgba(${r},${g},${b2},0.04)`;
          ctx.fill();
        }
      }

      // Draw data points
      for (let i = 0; i < dataPoints.length; i++) {
        const p = dataPoints[i];
        const cluster = assignments[i];
        const color = cluster >= 0 ? CLUSTER_COLORS[cluster % CLUSTER_COLORS.length] : 'rgba(255,255,255,0.4)';

        // Glow
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 8);
        glow.addColorStop(0, color.replace(')', ',0.3)').replace('#', ''));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);

        // Parse hex color for glow
        if (color.startsWith('#')) {
          const r = parseInt(color.slice(1, 3), 16);
          const g = parseInt(color.slice(3, 5), 16);
          const b2 = parseInt(color.slice(5, 7), 16);
          const glow2 = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 8);
          glow2.addColorStop(0, `rgba(${r},${g},${b2},0.25)`);
          glow2.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow2;
        } else {
          ctx.fillStyle = glow;
        }
        ctx.fill();

        // Dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      // Draw centroids
      for (let c = 0; c < centroids.length; c++) {
        const ct = centroids[c];
        const color = CLUSTER_COLORS[c % CLUSTER_COLORS.length];
        const r = parseInt(color.slice(1, 3), 16) || 0;
        const g = parseInt(color.slice(3, 5), 16) || 0;
        const b2 = parseInt(color.slice(5, 7), 16) || 0;

        // Outer glow
        const glow = ctx.createRadialGradient(ct.x, ct.y, 0, ct.x, ct.y, 24);
        glow.addColorStop(0, `rgba(${r},${g},${b2},0.4)`);
        glow.addColorStop(1, `rgba(${r},${g},${b2},0)`);
        ctx.beginPath();
        ctx.arc(ct.x, ct.y, 24, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Star shape for centroid
        drawStar(ctx, ct.x, ct.y, 5, 10, 5);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
      let rot = -Math.PI / 2;
      const step = Math.PI / spikes;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const x = cx + Math.cos(rot + step * i) * r;
        const y = cy + Math.sin(rot + step * i) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    resize();
    const resizeObs = new ResizeObserver(() => resize());
    resizeObs.observe(canvas.parentElement);

    // Slider listeners
    const kSlider = document.getElementById(`mlp-km-k-${winId}`);
    const nSlider = document.getElementById(`mlp-km-n-${winId}`);
    kSlider.addEventListener('input', () => {
      document.getElementById(`mlp-km-k-val-${winId}`).textContent = kSlider.value;
    });
    nSlider.addEventListener('input', () => {
      document.getElementById(`mlp-km-n-val-${winId}`).textContent = nSlider.value;
    });

    document.getElementById(`mlp-km-gen-${winId}`).addEventListener('click', generate);
    document.getElementById(`mlp-km-step-${winId}`).addEventListener('click', step);
    document.getElementById(`mlp-km-run-${winId}`).addEventListener('click', autoRun);
    document.getElementById(`mlp-km-reset-${winId}`).addEventListener('click', resetCentroids);

    // Generate initial data
    setTimeout(generate, 200);

    state.kmCleanup = () => {
      stopAuto();
      resizeObs.disconnect();
    };
  }

  /* ==========================================
     APP REGISTRATION
     ========================================== */
  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['ml-playground'] = {
    init(bodyEl, winId) {
      injectStyles();

      const state = { activeTab: 'nn' };

      const tabs = [
        { id: 'nn', label: 'Neural Network' },
        { id: 'sentiment', label: 'Sentiment' },
        { id: 'classifier', label: 'Image Classifier' },
        { id: 'regression', label: 'Linear Regression' },
        { id: 'kmeans', label: 'K-Means' }
      ];

      bodyEl.innerHTML = `
        <div class="mlp-app" id="mlp-app-${winId}">
          <div class="mlp-tabs" id="mlp-tabs-${winId}">
            ${tabs.map(t => `<button class="mlp-tab${t.id === 'nn' ? ' active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
          </div>
          <div class="mlp-content">
            ${tabs.map(t => `<div class="mlp-panel${t.id === 'nn' ? ' active' : ''}" id="mlp-panel-${t.id}-${winId}"></div>`).join('')}
          </div>
        </div>
      `;

      // Initialize the first tab
      initNeuralNet(document.getElementById(`mlp-panel-nn-${winId}`), winId, state);
      const initialized = { nn: true };

      // Tab switching
      const tabsEl = document.getElementById(`mlp-tabs-${winId}`);
      tabsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.mlp-tab');
        if (!btn) return;
        const tabId = btn.dataset.tab;
        if (tabId === state.activeTab) return;

        state.activeTab = tabId;
        tabsEl.querySelectorAll('.mlp-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tabId));
        tabs.forEach(t => {
          const panel = document.getElementById(`mlp-panel-${t.id}-${winId}`);
          if (panel) panel.classList.toggle('active', t.id === tabId);
        });

        // Lazy-initialize tabs
        if (!initialized[tabId]) {
          initialized[tabId] = true;
          const panel = document.getElementById(`mlp-panel-${tabId}-${winId}`);
          switch (tabId) {
            case 'sentiment': initSentiment(panel, winId, state); break;
            case 'classifier': initImageClassifier(panel, winId, state); break;
            case 'regression': initLinearRegression(panel, winId, state); break;
            case 'kmeans': initKMeans(panel, winId, state); break;
          }
        }
      });

      instances[winId] = state;
    },

    destroy(winId) {
      const state = instances[winId];
      if (state) {
        if (state.nnCleanup) state.nnCleanup();
        if (state.lrCleanup) state.lrCleanup();
        if (state.kmCleanup) state.kmCleanup();
        delete instances[winId];
      }
    }
  };
})();
