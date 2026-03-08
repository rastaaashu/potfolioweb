// Paint App
(function () {
  const instances = {};

  const TOOLS = [
    { id: 'pen', label: 'Pen', icon: '\u270F' },
    { id: 'brush', label: 'Brush', icon: '\uD83D\uDD8C' },
    { id: 'eraser', label: 'Eraser', icon: '\uD83E\uDDF9' },
    { id: 'line', label: 'Line', icon: '\u2571' },
    { id: 'rectangle', label: 'Rect', icon: '\u25AD' },
    { id: 'circle', label: 'Circle', icon: '\u25EF' },
    { id: 'fill-bucket', label: 'Fill', icon: '\uD83E\uDEA3' },
    { id: 'text', label: 'Text', icon: 'T' }
  ];

  let stylesInjected = false;
  function injectStyles() {
    if (stylesInjected) return;
    stylesInjected = true;
    const style = document.createElement('style');
    style.textContent = `
      .paint-app {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: #2a2a2e;
        color: #e0e0e0;
        font-family: inherit;
        overflow: hidden;
      }
      .paint-toolbar {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 8px;
        background: #1e1e22;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      .paint-tool {
        width: 32px;
        height: 32px;
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 4px;
        background: rgba(255,255,255,0.05);
        color: #d1d5db;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
      }
      .paint-tool:hover {
        background: rgba(255,255,255,0.12);
      }
      .paint-tool.active {
        background: var(--accent, #e91e63);
        color: #fff;
        border-color: var(--accent, #e91e63);
      }
      .paint-toolbar .separator {
        width: 1px;
        height: 24px;
        background: rgba(255,255,255,0.12);
        margin: 0 4px;
      }
      .paint-toolbar input[type="color"] {
        width: 32px;
        height: 32px;
        border: 1px solid rgba(255,255,255,0.15);
        border-radius: 4px;
        padding: 2px;
        background: transparent;
        cursor: pointer;
      }
      .paint-toolbar input[type="range"] {
        width: 80px;
        accent-color: var(--accent, #e91e63);
      }
      .paint-toolbar .size-label {
        font-size: 11px;
        color: #9ca3af;
        min-width: 22px;
        text-align: center;
      }
      .paint-toolbar .action-btn {
        padding: 4px 10px;
        border-radius: 4px;
        border: 1px solid rgba(255,255,255,0.1);
        background: rgba(255,255,255,0.05);
        color: #d1d5db;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .paint-toolbar .action-btn:hover {
        background: rgba(255,255,255,0.12);
      }
      .paint-canvas-wrap {
        flex: 1;
        overflow: hidden;
        position: relative;
        background: #fff;
      }
      .paint-canvas-wrap canvas {
        display: block;
        cursor: crosshair;
      }
    `;
    document.head.appendChild(style);
  }

  function createUI(bodyEl, winId) {
    bodyEl.innerHTML = `
      <div class="paint-app" id="paint-app-${winId}">
        <div class="paint-toolbar" id="paint-toolbar-${winId}">
          ${TOOLS.map(t => `<button class="paint-tool${t.id === 'pen' ? ' active' : ''}" data-tool="${t.id}" title="${t.label}">${t.icon}</button>`).join('')}
          <div class="separator"></div>
          <input type="color" id="paint-color-${winId}" value="#000000" title="Color">
          <div class="separator"></div>
          <input type="range" id="paint-size-${winId}" min="1" max="50" value="3" title="Brush size">
          <span class="size-label" id="paint-size-label-${winId}">3</span>
          <div class="separator"></div>
          <button class="action-btn" id="paint-clear-${winId}" title="Clear">Clear</button>
          <button class="action-btn" id="paint-undo-${winId}" title="Undo (Ctrl+Z)">Undo</button>
          <button class="action-btn" id="paint-redo-${winId}" title="Redo (Ctrl+Y)">Redo</button>
          <button class="action-btn" id="paint-save-${winId}" title="Save">Save</button>
        </div>
        <div class="paint-canvas-wrap" id="paint-wrap-${winId}">
          <canvas id="paint-canvas-${winId}"></canvas>
        </div>
      </div>
    `;
    injectStyles();
  }

  function initInstance(bodyEl, winId) {
    createUI(bodyEl, winId);

    const canvas = document.getElementById(`paint-canvas-${winId}`);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const wrap = document.getElementById(`paint-wrap-${winId}`);

    const state = {
      tool: 'pen',
      color: '#000000',
      size: 3,
      drawing: false,
      lastX: 0,
      lastY: 0,
      startX: 0,
      startY: 0,
      history: [],
      historyIndex: -1,
      maxHistory: 20,
      shapeSnapshot: null
    };
    instances[winId] = { state, canvas, ctx, wrap };

    // Size canvas
    function resizeCanvas() {
      const rect = wrap.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w <= 0 || h <= 0) return;

      // Save current content
      let imgData = null;
      if (canvas.width > 0 && canvas.height > 0) {
        imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      }

      canvas.width = w;
      canvas.height = h;

      // Fill white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      // Restore old content
      if (imgData) {
        ctx.putImageData(imgData, 0, 0);
      }
    }

    // Use ResizeObserver for reliable resize detection
    const resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(wrap);
    state._resizeObserver = resizeObserver;

    // Initial sizing after layout settles
    requestAnimationFrame(() => {
      resizeCanvas();
      saveState();
    });

    function saveState() {
      if (canvas.width === 0 || canvas.height === 0) return;
      // Trim future states
      state.history = state.history.slice(0, state.historyIndex + 1);
      state.history.push(canvas.toDataURL());
      if (state.history.length > state.maxHistory) {
        state.history.shift();
      }
      state.historyIndex = state.history.length - 1;
    }

    function restoreState(index) {
      if (index < 0 || index >= state.history.length) return;
      state.historyIndex = index;
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = state.history[index];
    }

    function undo() {
      if (state.historyIndex > 0) {
        restoreState(state.historyIndex - 1);
      }
    }

    function redo() {
      if (state.historyIndex < state.history.length - 1) {
        restoreState(state.historyIndex + 1);
      }
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    }

    function startDraw(e) {
      e.preventDefault();
      const pos = getPos(e);
      state.drawing = true;
      state.lastX = pos.x;
      state.lastY = pos.y;
      state.startX = pos.x;
      state.startY = pos.y;

      if (state.tool === 'line' || state.tool === 'rectangle' || state.tool === 'circle') {
        state.shapeSnapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      }

      if (state.tool === 'pen' || state.tool === 'brush' || state.tool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.strokeStyle = state.tool === 'eraser' ? '#ffffff' : state.color;
        ctx.lineWidth = state.tool === 'brush' ? state.size * 3 : state.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      if (state.tool === 'fill-bucket') {
        floodFill(Math.round(pos.x), Math.round(pos.y), state.color);
        saveState();
        state.drawing = false;
      }

      if (state.tool === 'text') {
        const text = prompt('Enter text:');
        if (text) {
          ctx.font = `${Math.max(state.size * 4, 14)}px sans-serif`;
          ctx.fillStyle = state.color;
          ctx.fillText(text, pos.x, pos.y);
          saveState();
        }
        state.drawing = false;
      }
    }

    function moveDraw(e) {
      if (!state.drawing) return;
      e.preventDefault();
      const pos = getPos(e);

      if (state.tool === 'pen' || state.tool === 'brush' || state.tool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(state.lastX, state.lastY);
        ctx.lineTo(pos.x, pos.y);
        ctx.strokeStyle = state.tool === 'eraser' ? '#ffffff' : state.color;
        ctx.lineWidth = state.tool === 'brush' ? state.size * 3 : state.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        state.lastX = pos.x;
        state.lastY = pos.y;
      }

      if (state.tool === 'line' || state.tool === 'rectangle' || state.tool === 'circle') {
        // Restore snapshot before drawing shape preview
        if (state.shapeSnapshot) {
          ctx.putImageData(state.shapeSnapshot, 0, 0);
        }
        ctx.strokeStyle = state.color;
        ctx.lineWidth = state.size;
        ctx.lineCap = 'round';

        if (state.tool === 'line') {
          ctx.beginPath();
          ctx.moveTo(state.startX, state.startY);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
        } else if (state.tool === 'rectangle') {
          ctx.strokeRect(state.startX, state.startY, pos.x - state.startX, pos.y - state.startY);
        } else if (state.tool === 'circle') {
          const rx = Math.abs(pos.x - state.startX) / 2;
          const ry = Math.abs(pos.y - state.startY) / 2;
          const cx = state.startX + (pos.x - state.startX) / 2;
          const cy = state.startY + (pos.y - state.startY) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    function endDraw(e) {
      if (!state.drawing) return;
      state.drawing = false;
      state.shapeSnapshot = null;
      saveState();
    }

    function floodFill(startX, startY, fillColor) {
      if (startX < 0 || startY < 0 || startX >= canvas.width || startY >= canvas.height) return;

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const w = canvas.width;
      const h = canvas.height;

      // Parse fill color
      const tmp = document.createElement('canvas').getContext('2d');
      tmp.fillStyle = fillColor;
      tmp.fillRect(0, 0, 1, 1);
      const fc = tmp.getImageData(0, 0, 1, 1).data;

      const startIdx = (startY * w + startX) * 4;
      const sr = data[startIdx], sg = data[startIdx + 1], sb = data[startIdx + 2], sa = data[startIdx + 3];

      // If target color is the same as fill color, return
      if (sr === fc[0] && sg === fc[1] && sb === fc[2] && sa === fc[3]) return;

      const tolerance = 10;
      function matches(i) {
        return Math.abs(data[i] - sr) <= tolerance &&
               Math.abs(data[i + 1] - sg) <= tolerance &&
               Math.abs(data[i + 2] - sb) <= tolerance &&
               Math.abs(data[i + 3] - sa) <= tolerance;
      }

      const stack = [[startX, startY]];
      const visited = new Uint8Array(w * h);
      // Limit iterations to avoid freezing on large areas
      let iterations = 0;
      const maxIterations = w * h;

      while (stack.length > 0 && iterations < maxIterations) {
        iterations++;
        const [x, y] = stack.pop();
        const idx = y * w + x;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        if (visited[idx]) continue;
        const pi = idx * 4;
        if (!matches(pi)) continue;

        visited[idx] = 1;
        data[pi] = fc[0];
        data[pi + 1] = fc[1];
        data[pi + 2] = fc[2];
        data[pi + 3] = fc[3];

        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }

      ctx.putImageData(imageData, 0, 0);
    }

    // Event listeners - mouse
    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    canvas.addEventListener('mouseup', endDraw);
    canvas.addEventListener('mouseleave', endDraw);

    // Touch
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw);
    canvas.addEventListener('touchcancel', endDraw);

    // Toolbar - tools
    const toolbar = document.getElementById(`paint-toolbar-${winId}`);
    toolbar.addEventListener('click', (e) => {
      const toolBtn = e.target.closest('.paint-tool');
      if (toolBtn) {
        state.tool = toolBtn.dataset.tool;
        toolbar.querySelectorAll('.paint-tool').forEach(b => b.classList.remove('active'));
        toolBtn.classList.add('active');
      }
    });

    // Color
    const colorInput = document.getElementById(`paint-color-${winId}`);
    colorInput.addEventListener('input', (e) => {
      state.color = e.target.value;
    });

    // Size
    const sizeInput = document.getElementById(`paint-size-${winId}`);
    const sizeLabel = document.getElementById(`paint-size-label-${winId}`);
    sizeInput.addEventListener('input', (e) => {
      state.size = parseInt(e.target.value);
      sizeLabel.textContent = state.size;
    });

    // Clear
    document.getElementById(`paint-clear-${winId}`).addEventListener('click', () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      saveState();
    });

    // Undo / Redo
    document.getElementById(`paint-undo-${winId}`).addEventListener('click', undo);
    document.getElementById(`paint-redo-${winId}`).addEventListener('click', redo);

    // Save
    document.getElementById(`paint-save-${winId}`).addEventListener('click', async () => {
      const dataUrl = canvas.toDataURL('image/png');
      const filename = `painting_${Date.now()}.png`;
      if (typeof VFS !== 'undefined') {
        await VFS.createFile(`/home/rastaman/Pictures/${filename}`, dataUrl);
        if (typeof NotificationSystem !== 'undefined') {
          NotificationSystem.success('Saved', `${filename} saved to Pictures`);
        }
      } else {
        // Fallback: download
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        a.click();
      }
    });

    // Keyboard shortcuts
    function onKeyDown(e) {
      // Only handle if this window is focused
      const winEl = document.getElementById(winId);
      if (!winEl || !winEl.classList.contains('focused')) return;

      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        redo();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    state._onKeyDown = onKeyDown;
  }

  function destroyInstance(winId) {
    const inst = instances[winId];
    if (!inst) return;

    if (inst.state._onKeyDown) {
      document.removeEventListener('keydown', inst.state._onKeyDown);
    }
    if (inst.state._resizeObserver) {
      inst.state._resizeObserver.disconnect();
    }

    delete instances[winId];
  }

  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['paint'] = {
    init: initInstance,
    destroy: destroyInstance
  };
})();
