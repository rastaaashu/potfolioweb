// ============================================================================
// RastamanOS Kernel - Production Window Manager
// ============================================================================
// Core window management: creation, destruction, drag, resize, snap, shake,
// virtual desktops, keyboard shortcuts, run dialog, lock screen, window memory.
// All animations powered by GSAP. Never animates top/left directly.
// ============================================================================

const Kernel = (() => {
  'use strict';

  // ─── Internal State ──────────────────────────────────────────────────
  const _state = {
    windows: {},
    windowOrder: [],
    nextZIndex: 100,
    nextPid: 1000,
    container: null,
    cascadeOffset: 0,

    // Show desktop toggle
    desktopShown: false,
    savedMinimizedState: {},

    // Virtual desktops
    desktops: [{ id: 0, name: 'Desktop 1', windowIds: [] }],
    activeDesktop: 0,

    // Alt-Tab switcher
    altTabActive: false,
    altTabIndex: 0,
    altTabOverlay: null,

    // Run dialog
    runDialogOpen: false,
    runDialogEl: null,
    runHistory: JSON.parse(localStorage.getItem('rastaman-run-history') || '[]'),

    // Lock screen
    lockClockInterval: null,

    // Snap assist
    snapPreview: null,
    snapAssistOverlay: null,

    // App scripts cache
    appScripts: {},

    // IndexedDB handle
    db: null,
    DB_NAME: 'RastamanOS_WindowMemory',
    DB_STORE: 'windowStates',
    DB_VERSION: 1,
  };

  // ─── App Definitions ────────────────────────────────────────────────
  const apps = {
    'terminal':           { name: 'Terminal',            icon: '\uD83D\uDCBB', width: 700,  height: 450, script: 'assets/js/apps/terminal-app.js' },
    'portfolio':          { name: 'Portfolio',           icon: '\uD83D\uDCBC', width: 800,  height: 600, script: 'assets/js/apps/portfolio.js' },
    'projects':           { name: 'Projects',            icon: '\uD83D\uDCC4', width: 850,  height: 600, script: 'assets/js/apps/projects.js' },
    'file-manager':       { name: 'File Manager',        icon: '\uD83D\uDCC1', width: 700,  height: 500, script: 'assets/js/apps/file-manager.js' },
    'city':               { name: 'RastaCity',           icon: '\uD83C\uDFD9\uFE0F', width: 900, height: 600, script: 'assets/js/apps/city.js' },
    'text-editor':        { name: 'Code Editor',         icon: '\uD83D\uDCDD', width: 800,  height: 550, script: 'assets/js/apps/text-editor.js' },
    'calculator':         { name: 'Calculator',          icon: '\uD83E\uDDAE', width: 350,  height: 500, script: 'assets/js/apps/calculator.js' },
    'settings':           { name: 'Settings',            icon: '\u2699\uFE0F', width: 700,  height: 500, script: 'assets/js/apps/settings.js' },
    'browser':            { name: 'Browser',             icon: '\uD83C\uDF10', width: 800,  height: 550, script: 'assets/js/apps/browser.js' },
    'music-player':       { name: 'Music Player',        icon: '\uD83C\uDFB5', width: 400,  height: 500, script: 'assets/js/apps/music-player.js' },
    'weather':            { name: 'Weather',             icon: '\u26C5',       width: 420,  height: 480, script: 'assets/js/apps/weather.js' },
    'paint':              { name: 'Paint',               icon: '\uD83C\uDFA8', width: 700,  height: 500, script: 'assets/js/apps/paint.js' },
    'ai-chat':            { name: 'AI Chat',             icon: '\uD83E\uDD16', width: 500,  height: 550, script: 'assets/js/apps/ai-chat.js' },
    'calendar':           { name: 'Calendar',            icon: '\uD83D\uDCC5', width: 500,  height: 450, script: 'assets/js/apps/calendar.js' },
    'snake':              { name: 'Snake',               icon: '\uD83D\uDC0D', width: 440,  height: 520, script: 'assets/js/apps/snake.js' },
    'skills':             { name: 'Skills',              icon: '\uD83D\uDCCA', width: 600,  height: 500, script: 'assets/js/apps/skills.js' },
    'system-monitor':     { name: 'System Monitor',      icon: '\uD83D\uDCC8', width: 650,  height: 500, script: 'assets/js/apps/system-monitor.js' },
    'ml-playground':      { name: 'ML Playground',       icon: '\uD83E\uDDE0', width: 800,  height: 600, script: 'assets/js/apps/ml-playground.js' },
    'blockchain-explorer':{ name: 'Blockchain Explorer', icon: '\u26D3\uFE0F', width: 800,  height: 550, script: 'assets/js/apps/blockchain-explorer.js' },
    'image-viewer':       { name: 'Image Viewer',        icon: '\uD83D\uDDBC\uFE0F', width: 650, height: 500, script: 'assets/js/apps/image-viewer.js' },
    'app-store':          { name: 'App Store',           icon: '\uD83D\uDED2', width: 750,  height: 550, script: 'assets/js/apps/app-store.js' },
    'task-manager':       { name: 'Task Manager',        icon: '\uD83D\uDCCB', width: 600,  height: 450, script: 'assets/js/apps/task-manager.js' },
    'hire-me':            { name: 'Hire Me',             icon: '\uD83D\uDCE9', width: 600,  height: 450, script: 'assets/js/apps/hire-me.js' },
  };

  // ─── IndexedDB for Window Memory ────────────────────────────────────
  function _openDB() {
    return new Promise((resolve, reject) => {
      if (_state.db) { resolve(_state.db); return; }
      const req = indexedDB.open(_state.DB_NAME, _state.DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(_state.DB_STORE)) {
          db.createObjectStore(_state.DB_STORE, { keyPath: 'appId' });
        }
      };
      req.onsuccess = (e) => {
        _state.db = e.target.result;
        resolve(_state.db);
      };
      req.onerror = () => resolve(null);
    });
  }

  async function _saveWindowState(appId, state) {
    try {
      const db = await _openDB();
      if (!db) return;
      const tx = db.transaction(_state.DB_STORE, 'readwrite');
      tx.objectStore(_state.DB_STORE).put({ appId, ...state });
    } catch (_) { /* silent */ }
  }

  async function _loadWindowState(appId) {
    try {
      const db = await _openDB();
      if (!db) return null;
      return new Promise((resolve) => {
        const tx = db.transaction(_state.DB_STORE, 'readonly');
        const req = tx.objectStore(_state.DB_STORE).get(appId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) { return null; }
  }

  function _persistCurrentBounds(winId) {
    const w = _state.windows[winId];
    if (!w) return;
    const rect = w.el.getBoundingClientRect();
    _saveWindowState(w.appId, {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
      maximized: w.maximized,
    });
  }

  // ─── Utility ─────────────────────────────────────────────────────────
  function _taskbarHeight() {
    const tb = document.getElementById('taskbar');
    return tb ? tb.offsetHeight : 48;
  }

  function _viewportW() { return window.innerWidth; }
  function _viewportH() { return window.innerHeight - _taskbarHeight(); }
  function _isMobile() { return window.innerWidth < 600; }

  function _getFocusedWindowId() {
    for (const id of Object.keys(_state.windows)) {
      if (_state.windows[id].el.classList.contains('focused')) return id;
    }
    return null;
  }

  function _isInputFocused() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || el.isContentEditable || el.closest('.xterm');
  }

  // ─── Snap Preview Ghost ──────────────────────────────────────────────
  function _createSnapPreview() {
    if (_state.snapPreview) return _state.snapPreview;
    const el = document.createElement('div');
    el.className = 'snap-preview-ghost';
    Object.assign(el.style, {
      position: 'fixed',
      top: '0', left: '0',
      width: '0', height: '0',
      background: 'rgba(var(--accent-rgb, 100,149,237), 0.18)',
      border: '2px solid rgba(var(--accent-rgb, 100,149,237), 0.5)',
      borderRadius: '12px',
      zIndex: '99999',
      pointerEvents: 'none',
      display: 'none',
      transition: 'all 0.15s ease',
      backdropFilter: 'blur(2px)',
    });
    document.body.appendChild(el);
    _state.snapPreview = el;
    return el;
  }

  function _showSnapPreview(zone) {
    const el = _createSnapPreview();
    const vw = _viewportW();
    const vh = _viewportH();
    const halfW = Math.floor(vw / 2);
    const halfH = Math.floor(vh / 2);

    const zones = {
      'left':         { x: 0,     y: 0,     w: halfW, h: vh },
      'right':        { x: halfW, y: 0,     w: halfW, h: vh },
      'top':          { x: 0,     y: 0,     w: vw,    h: vh }, // maximize
      'top-left':     { x: 0,     y: 0,     w: halfW, h: halfH },
      'top-right':    { x: halfW, y: 0,     w: halfW, h: halfH },
      'bottom-left':  { x: 0,     y: halfH, w: halfW, h: halfH },
      'bottom-right': { x: halfW, y: halfH, w: halfW, h: halfH },
    };

    const z = zones[zone];
    if (!z) { _hideSnapPreview(); return; }

    el.style.display = 'block';
    el.style.left = z.x + 'px';
    el.style.top = z.y + 'px';
    el.style.width = z.w + 'px';
    el.style.height = z.h + 'px';
  }

  function _hideSnapPreview() {
    if (_state.snapPreview) {
      _state.snapPreview.style.display = 'none';
    }
  }

  function _detectSnapZone(clientX, clientY) {
    const threshold = 20;
    const vw = _viewportW();
    const vh = _viewportH();

    const atLeft = clientX <= threshold;
    const atRight = clientX >= vw - threshold;
    const atTop = clientY <= threshold;
    const atBottom = clientY >= vh - threshold;

    if (atTop && atLeft) return 'top-left';
    if (atTop && atRight) return 'top-right';
    if (atBottom && atLeft) return 'bottom-left';
    if (atBottom && atRight) return 'bottom-right';
    if (atLeft) return 'left';
    if (atRight) return 'right';
    if (atTop) return 'top';
    return null;
  }

  function _applySnapZone(winId, zone) {
    const w = _state.windows[winId];
    if (!w) return;

    const vw = _viewportW();
    const vh = _viewportH();
    const halfW = Math.floor(vw / 2);
    const halfH = Math.floor(vh / 2);

    if (zone === 'top') {
      // Maximize via snap
      _maximizeWindow(winId);
      return;
    }

    // Save previous bounds before snapping
    if (!w.prevBounds) {
      const rect = w.el.getBoundingClientRect();
      w.prevBounds = { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
    }

    const targets = {
      'left':         { x: 0,     y: 0,     w: halfW, h: vh },
      'right':        { x: halfW, y: 0,     w: halfW, h: vh },
      'top-left':     { x: 0,     y: 0,     w: halfW, h: halfH },
      'top-right':    { x: halfW, y: 0,     w: halfW, h: halfH },
      'bottom-left':  { x: 0,     y: halfH, w: halfW, h: halfH },
      'bottom-right': { x: halfW, y: halfH, w: halfW, h: halfH },
    };

    const t = targets[zone];
    if (!t) return;

    w.snapped = zone;
    w.el.style.width = t.w + 'px';
    w.el.style.height = t.h + 'px';

    gsap.to(w.el, {
      x: t.x,
      y: t.y,
      duration: 0.2,
      ease: 'power2.out',
      onComplete: () => {
        _persistCurrentBounds(winId);
        // Show snap assist for left/right snaps
        if (zone === 'left' || zone === 'right') {
          _showSnapAssist(winId, zone);
        }
      }
    });
  }

  // ─── Snap Assist ─────────────────────────────────────────────────────
  function _showSnapAssist(excludeWinId, side) {
    _hideSnapAssist();

    const otherWindows = Object.values(_state.windows).filter(
      w => w.id !== excludeWinId && !w.minimized
    );
    if (otherWindows.length === 0) return;

    const overlay = document.createElement('div');
    overlay.className = 'snap-assist-overlay';
    const oppositeSide = side === 'left' ? 'right' : 'left';
    const vw = _viewportW();
    const vh = _viewportH();
    const halfW = Math.floor(vw / 2);

    Object.assign(overlay.style, {
      position: 'fixed',
      top: '0',
      left: oppositeSide === 'right' ? halfW + 'px' : '0',
      width: halfW + 'px',
      height: vh + 'px',
      background: 'rgba(0,0,0,0.5)',
      backdropFilter: 'blur(10px)',
      zIndex: '99998',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
      padding: '24px',
      cursor: 'pointer',
    });

    otherWindows.forEach(w => {
      const card = document.createElement('div');
      const appDef = apps[w.appId];
      Object.assign(card.style, {
        width: '140px',
        height: '100px',
        background: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(255,255,255,0.2)',
        borderRadius: '10px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'transform 0.15s, background 0.15s',
        color: '#fff',
        fontSize: '13px',
        gap: '8px',
      });
      card.innerHTML = `<span style="font-size:28px">${appDef ? appDef.icon : ''}</span><span>${appDef ? appDef.name : w.appId}</span>`;
      card.addEventListener('mouseenter', () => { card.style.background = 'rgba(255,255,255,0.2)'; card.style.transform = 'scale(1.05)'; });
      card.addEventListener('mouseleave', () => { card.style.background = 'rgba(255,255,255,0.1)'; card.style.transform = 'scale(1)'; });
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        _hideSnapAssist();
        _applySnapZone(w.id, oppositeSide);
        _bringToFront(w.id);
      });
      overlay.appendChild(card);
    });

    overlay.addEventListener('click', () => _hideSnapAssist());

    gsap.set(overlay, { opacity: 0 });
    document.body.appendChild(overlay);
    gsap.to(overlay, { opacity: 1, duration: 0.2 });

    _state.snapAssistOverlay = overlay;

    // Auto-dismiss after 4 seconds
    setTimeout(() => _hideSnapAssist(), 4000);
  }

  function _hideSnapAssist() {
    if (_state.snapAssistOverlay) {
      const el = _state.snapAssistOverlay;
      _state.snapAssistOverlay = null;
      gsap.to(el, { opacity: 0, duration: 0.15, onComplete: () => el.remove() });
    }
  }

  // ─── Aero Shake Detection ───────────────────────────────────────────
  function _createShakeDetector() {
    return {
      positions: [],
      reversals: 0,
      lastDirection: 0,
      shaken: false,
      minimizedByShake: [],

      reset() {
        this.positions = [];
        this.reversals = 0;
        this.lastDirection = 0;
      },

      track(x) {
        const now = performance.now();
        this.positions.push({ x, t: now });

        // Keep only last 1 second of data
        this.positions = this.positions.filter(p => now - p.t < 1000);

        if (this.positions.length < 3) return false;

        // Calculate direction changes
        const last = this.positions[this.positions.length - 1];
        const prev = this.positions[this.positions.length - 2];
        const dx = last.x - prev.x;

        if (Math.abs(dx) < 2) return false;

        const dir = dx > 0 ? 1 : -1;
        if (this.lastDirection !== 0 && dir !== this.lastDirection) {
          this.reversals++;
        }
        this.lastDirection = dir;

        // Reset reversals count from positions outside the window
        const windowPositions = this.positions.filter(p => now - p.t < 800);
        if (windowPositions.length < 2) {
          this.reversals = 0;
        }

        return this.reversals >= 4;
      },
    };
  }

  // ─── Window Creation ─────────────────────────────────────────────────
  async function openApp(appId) {
    const appDef = apps[appId];
    if (!appDef) {
      if (typeof NotificationSystem !== 'undefined') {
        NotificationSystem.error('Error', `Unknown app: ${appId}`);
      }
      return null;
    }

    if (typeof SoundSystem !== 'undefined') SoundSystem.playWindowOpen();

    const pid = _state.nextPid++;
    const winId = `win-${appId}-${pid}`;

    // Load saved state from IndexedDB
    const savedState = await _loadWindowState(appId);

    // Calculate position/size
    const isMobile = _isMobile();
    let w, h, x, y, startMaximized = false;

    if (isMobile) {
      w = _viewportW();
      h = _viewportH();
      x = 0;
      y = 0;
    } else if (savedState && !savedState.maximized) {
      w = Math.min(savedState.width || appDef.width, _viewportW() - 20);
      h = Math.min(savedState.height || appDef.height, _viewportH() - 20);
      x = Math.min(savedState.x || 0, _viewportW() - w - 10);
      y = Math.min(savedState.y || 0, _viewportH() - h - 10);
      x = Math.max(0, x);
      y = Math.max(0, y);
    } else if (savedState && savedState.maximized) {
      w = appDef.width;
      h = appDef.height;
      x = 50;
      y = 30;
      startMaximized = true;
    } else {
      // Cascade
      w = Math.min(appDef.width, _viewportW() - 40);
      h = Math.min(appDef.height, _viewportH() - 40);
      const offset = (_state.cascadeOffset % 10) * 30;
      x = Math.min(50 + offset, _viewportW() - w - 20);
      y = Math.min(30 + offset, _viewportH() - h - 20);
      _state.cascadeOffset++;
    }

    // Create window element
    const win = document.createElement('div');
    win.className = 'os-window';
    win.id = winId;
    win.dataset.appId = appId;
    win.dataset.pid = pid;

    // Set dimensions via style, position via transform
    win.style.width = w + 'px';
    win.style.height = h + 'px';
    win.style.position = 'absolute';
    win.style.left = '0';
    win.style.top = '0';
    win.style.willChange = 'transform, opacity';

    gsap.set(win, { x, y });

    win.innerHTML = `
      <div class="window-titlebar">
        <span class="window-titlebar-icon">${appDef.icon}</span>
        <span class="window-titlebar-text">${appDef.name}</span>
        <div class="window-controls">
          <button class="window-btn window-btn-minimize" title="Minimize" aria-label="Minimize">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="2" y="5.5" width="8" height="1.5" rx="0.5" fill="currentColor"/></svg>
          </button>
          <button class="window-btn window-btn-maximize" title="Maximize" aria-label="Maximize">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="2" y="2" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>
          </button>
          <button class="window-btn window-btn-close" title="Close" aria-label="Close">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 3L9 9M9 3L3 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </button>
        </div>
      </div>
      <div class="window-body" id="body-${winId}"></div>
      <div class="resize-handle n"></div>
      <div class="resize-handle s"></div>
      <div class="resize-handle e"></div>
      <div class="resize-handle w"></div>
      <div class="resize-handle ne"></div>
      <div class="resize-handle nw"></div>
      <div class="resize-handle se"></div>
      <div class="resize-handle sw"></div>
    `;

    _state.container.appendChild(win);

    // Store window state
    const winState = {
      id: winId,
      appId,
      pid,
      el: win,
      minimized: false,
      maximized: false,
      snapped: null,
      prevBounds: null,
      shakeDetector: _createShakeDetector(),
      dragCleanup: null,
      resizeCleanups: [],
    };
    _state.windows[winId] = winState;

    // Add to active desktop
    _state.desktops[_state.activeDesktop].windowIds.push(winId);

    // Open animation
    gsap.fromTo(win,
      { scale: 0.85, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(1.7)', clearProps: 'scale' }
    );

    _bringToFront(winId);
    _setupWindowControls(winId);
    _setupDrag(winId);
    _setupResize(winId);

    // Lazy load and init app
    await _loadAppScript(appDef.script);
    const bodyEl = document.getElementById(`body-${winId}`);
    if (window.AppRegistry && window.AppRegistry[appId]) {
      try {
        window.AppRegistry[appId].init(bodyEl, winId);
      } catch (err) {
        console.error(`[Kernel] Failed to init app ${appId}:`, err);
      }
    }

    // Update taskbar
    if (typeof Taskbar !== 'undefined') Taskbar.addApp(winId, appId, appDef);

    // If should start maximized, do it after render
    if (startMaximized) {
      requestAnimationFrame(() => _maximizeWindow(winId));
    }

    return winId;
  }

  // ─── Script Loader ───────────────────────────────────────────────────
  function _loadAppScript(src) {
    if (_state.appScripts[src]) return Promise.resolve();
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => { _state.appScripts[src] = true; resolve(); };
      script.onerror = () => { console.warn('[Kernel] Failed to load:', src); resolve(); };
      document.head.appendChild(script);
    });
  }

  // ─── Window Controls ─────────────────────────────────────────────────
  function _setupWindowControls(winId) {
    const w = _state.windows[winId];
    const el = w.el;
    const titlebar = el.querySelector('.window-titlebar');

    // Button clicks
    el.querySelector('.window-btn-close').addEventListener('click', (e) => {
      e.stopPropagation();
      closeWindow(winId);
    });

    el.querySelector('.window-btn-minimize').addEventListener('click', (e) => {
      e.stopPropagation();
      minimizeWindow(winId);
    });

    el.querySelector('.window-btn-maximize').addEventListener('click', (e) => {
      e.stopPropagation();
      _maximizeWindow(winId);
    });

    // Double-click titlebar = maximize/restore toggle
    titlebar.addEventListener('dblclick', (e) => {
      if (e.target.closest('.window-controls')) return;
      _maximizeWindow(winId);
    });

    // Middle-click titlebar = close
    titlebar.addEventListener('mousedown', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        closeWindow(winId);
      }
    });

    // Right-click titlebar = context menu
    titlebar.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      _showWindowContextMenu(winId, e.clientX, e.clientY);
    });

    // Click anywhere on window = bring to front
    el.addEventListener('mousedown', () => _bringToFront(winId));
    el.addEventListener('touchstart', () => _bringToFront(winId), { passive: true });
  }

  function _showWindowContextMenu(winId, x, y) {
    const w = _state.windows[winId];
    if (!w) return;

    const items = [
      { label: w.maximized ? 'Restore' : 'Restore', disabled: !w.maximized && !w.snapped, action: () => _restoreFromMaximize(winId) },
      { label: 'Move', disabled: w.maximized, action: () => {} },
      { label: 'Size', disabled: w.maximized, action: () => {} },
      { type: 'separator' },
      { label: 'Minimize', action: () => minimizeWindow(winId) },
      { label: w.maximized ? 'Restore' : 'Maximize', action: () => _maximizeWindow(winId) },
      { type: 'separator' },
      { label: 'Close', shortcut: 'Alt+F4', action: () => closeWindow(winId) },
    ];

    if (typeof ContextMenu !== 'undefined' && ContextMenu.show) {
      ContextMenu.show(x, y, items);
    }
  }

  // ─── Focus / Z-Index ─────────────────────────────────────────────────
  function _bringToFront(winId) {
    const w = _state.windows[winId];
    if (!w) return;

    _state.nextZIndex++;
    w.el.style.zIndex = _state.nextZIndex;

    // Update focused/unfocused classes
    Object.values(_state.windows).forEach(win => {
      win.el.classList.remove('focused');
      win.el.classList.add('unfocused');
    });
    w.el.classList.add('focused');
    w.el.classList.remove('unfocused');

    if (typeof Taskbar !== 'undefined') Taskbar.setActive(winId);
  }

  // ─── Close ───────────────────────────────────────────────────────────
  function closeWindow(winId) {
    const w = _state.windows[winId];
    if (!w) return;

    if (typeof SoundSystem !== 'undefined') SoundSystem.playWindowClose();

    // App cleanup
    if (window.AppRegistry && window.AppRegistry[w.appId] && window.AppRegistry[w.appId].destroy) {
      try { window.AppRegistry[w.appId].destroy(winId); } catch (_) {}
    }

    // Persist before closing
    _persistCurrentBounds(winId);

    // Close animation
    gsap.to(w.el, {
      scale: 0.85,
      opacity: 0,
      duration: 0.15,
      ease: 'power2.in',
      onComplete: () => {
        if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
        // Cleanup event listeners
        if (w.dragCleanup) w.dragCleanup();
        w.resizeCleanups.forEach(fn => fn());
        // Remove from desktops
        _state.desktops.forEach(d => {
          d.windowIds = d.windowIds.filter(id => id !== winId);
        });
        delete _state.windows[winId];
        if (typeof Taskbar !== 'undefined') Taskbar.removeApp(winId);
      }
    });
  }

  // ─── Minimize ────────────────────────────────────────────────────────
  function minimizeWindow(winId) {
    const w = _state.windows[winId];
    if (!w || w.minimized) return;

    w.minimized = true;

    // Kill any existing animation on this window
    gsap.killTweensOf(w.el);

    // Try to animate towards the taskbar button
    const btn = document.getElementById(`taskbar-${winId}`);
    let targetX = _viewportW() / 2;
    let targetY = _viewportH() + 20;
    if (btn) {
      const rect = btn.getBoundingClientRect();
      targetX = rect.left + rect.width / 2;
      targetY = rect.top + rect.height / 2;
    }

    const winRect = w.el.getBoundingClientRect();
    const currentX = winRect.left + winRect.width / 2;
    const currentY = winRect.top + winRect.height / 2;

    // Store the transform values before animating
    const currentTransform = gsap.getProperty(w.el, 'x') || 0;
    const currentTransformY = gsap.getProperty(w.el, 'y') || 0;
    w._savedTransform = { x: currentTransform, y: currentTransformY };

    gsap.to(w.el, {
      x: currentTransform + (targetX - currentX),
      y: currentTransformY + (targetY - currentY),
      scale: 0.1,
      opacity: 0,
      duration: 0.25,
      ease: 'power3.in',
      onComplete: () => {
        // Only hide if still minimized (user may have clicked restore during animation)
        if (w.minimized) {
          w.el.style.display = 'none';
          // Reset transform for when we restore
          gsap.set(w.el, { x: currentTransform, y: currentTransformY, scale: 1, opacity: 1 });
        }
      }
    });

    if (typeof Taskbar !== 'undefined') Taskbar.setMinimized(winId, true);
  }

  // ─── Restore ─────────────────────────────────────────────────────────
  function restoreWindow(winId) {
    const w = _state.windows[winId];
    if (!w) return;

    // Kill any in-progress minimize animation
    gsap.killTweensOf(w.el);

    w.minimized = false;

    // Restore saved transform position if available
    if (w._savedTransform) {
      gsap.set(w.el, { x: w._savedTransform.x, y: w._savedTransform.y, scale: 1, opacity: 1 });
    }

    w.el.style.display = '';

    gsap.fromTo(w.el,
      { scale: 0.85, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(1.7)', clearProps: 'scale' }
    );

    _bringToFront(winId);
    if (typeof Taskbar !== 'undefined') Taskbar.setMinimized(winId, false);
  }

  // ─── Maximize Icon Swap ─────────────────────────────────────────────
  function _updateMaximizeIcon(el, isMaximized) {
    const btn = el.querySelector('.window-btn-maximize');
    if (!btn) return;
    if (isMaximized) {
      btn.title = 'Restore';
      btn.setAttribute('aria-label', 'Restore');
      btn.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="3.5" y="1" width="7" height="7" rx="1" stroke="currentColor" stroke-width="1.3" fill="none"/><rect x="1.5" y="3" width="7" height="7" rx="1" stroke="currentColor" stroke-width="1.3" fill="var(--bg-primary, #0a0a0f)"/></svg>';
    } else {
      btn.title = 'Maximize';
      btn.setAttribute('aria-label', 'Maximize');
      btn.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="2" y="2" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
    }
  }

  // ─── Maximize / Restore ──────────────────────────────────────────────
  function _maximizeWindow(winId) {
    const w = _state.windows[winId];
    if (!w) return;

    if (w.maximized) {
      _restoreFromMaximize(winId);
    } else {
      // Save current bounds
      const rect = w.el.getBoundingClientRect();
      w.prevBounds = {
        x: gsap.getProperty(w.el, 'x') || 0,
        y: gsap.getProperty(w.el, 'y') || 0,
        width: rect.width,
        height: rect.height,
      };

      w.maximized = true;
      w.snapped = null;
      w.el.classList.add('maximized');
      _updateMaximizeIcon(w.el, true);

      gsap.to(w.el, {
        x: 0,
        y: 0,
        width: _viewportW(),
        height: _viewportH(),
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => _persistCurrentBounds(winId),
      });
    }
  }

  function _restoreFromMaximize(winId) {
    const w = _state.windows[winId];
    if (!w) return;

    w.maximized = false;
    w.snapped = null;
    w.el.classList.remove('maximized');
    _updateMaximizeIcon(w.el, false);

    if (w.prevBounds) {
      gsap.to(w.el, {
        x: w.prevBounds.x,
        y: w.prevBounds.y,
        width: w.prevBounds.width,
        height: w.prevBounds.height,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => {
          w.prevBounds = null;
          _persistCurrentBounds(winId);
        },
      });
    }
  }

  // ─── Snap via Keyboard ───────────────────────────────────────────────
  function _snapWindowKeyboard(winId, side) {
    const w = _state.windows[winId];
    if (!w) return;

    if (w.maximized) {
      _restoreFromMaximize(winId);
      return;
    }

    // If already snapped to the same side, cycle through quadrants
    if (w.snapped === side) {
      // Just restore
      _restoreFromMaximize(winId);
      return;
    }

    _applySnapZone(winId, side);
  }

  // ─── Drag System ─────────────────────────────────────────────────────
  function _setupDrag(winId) {
    const w = _state.windows[winId];
    const titlebar = w.el.querySelector('.window-titlebar');
    const shake = w.shakeDetector;

    let isDragging = false;
    let startMouseX = 0, startMouseY = 0;
    let startTransX = 0, startTransY = 0;
    let currentSnapZone = null;
    let rafId = null;
    let pendingX = 0, pendingY = 0;

    function onStart(e) {
      if (e.target.closest('.window-controls')) return;
      if (e.button && e.button !== 0) return;

      // If maximized, un-maximize first and reposition under cursor
      if (w.maximized) {
        const rect = w.el.getBoundingClientRect();
        const clickRatio = (e.clientX || (e.touches && e.touches[0].clientX) || 0) / rect.width;
        _restoreFromMaximize(winId);
        // After restoring, position so cursor is at same relative position
        requestAnimationFrame(() => {
          const newW = w.el.getBoundingClientRect().width;
          const newX = (e.clientX || (e.touches && e.touches[0].clientX) || 0) - newW * clickRatio;
          const newY = (e.clientY || (e.touches && e.touches[0].clientY) || 0) - 18;
          gsap.set(w.el, { x: newX, y: Math.max(0, newY) });
          startTransX = newX;
          startTransY = Math.max(0, newY);
        });
      }

      isDragging = true;
      shake.reset();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      startMouseX = clientX;
      startMouseY = clientY;
      startTransX = gsap.getProperty(w.el, 'x') || 0;
      startTransY = gsap.getProperty(w.el, 'y') || 0;

      w.el.style.willChange = 'transform';
      _hideSnapAssist();
    }

    function onMove(e) {
      if (!isDragging) return;

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      pendingX = startTransX + (clientX - startMouseX);
      pendingY = Math.max(0, startTransY + (clientY - startMouseY));

      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          gsap.set(w.el, { x: pendingX, y: pendingY });
          rafId = null;
        });
      }

      // Snap preview
      const zone = _detectSnapZone(clientX, clientY);
      if (zone !== currentSnapZone) {
        currentSnapZone = zone;
        if (zone) {
          _showSnapPreview(zone);
        } else {
          _hideSnapPreview();
        }
      }

      // Aero shake detection
      if (shake.track(clientX)) {
        shake.reset();
        _aeroShake(winId);
      }
    }

    function onEnd() {
      if (!isDragging) return;
      isDragging = false;
      w.el.style.willChange = '';

      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      _hideSnapPreview();

      // Apply snap zone if any
      if (currentSnapZone) {
        _applySnapZone(winId, currentSnapZone);
        currentSnapZone = null;
      } else {
        _persistCurrentBounds(winId);
      }
    }

    titlebar.addEventListener('mousedown', onStart);
    titlebar.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchend', onEnd);

    // Cleanup function
    w.dragCleanup = () => {
      titlebar.removeEventListener('mousedown', onStart);
      titlebar.removeEventListener('touchstart', onStart);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchend', onEnd);
    };
  }

  // ─── Aero Shake ──────────────────────────────────────────────────────
  function _aeroShake(winId) {
    const w = _state.windows[winId];
    if (!w) return;

    if (w.shakeDetector.shaken) {
      // Restore all previously minimized
      w.shakeDetector.minimizedByShake.forEach(id => {
        if (_state.windows[id]) restoreWindow(id);
      });
      w.shakeDetector.minimizedByShake = [];
      w.shakeDetector.shaken = false;
    } else {
      // Minimize all OTHER windows
      w.shakeDetector.minimizedByShake = [];
      Object.keys(_state.windows).forEach(id => {
        if (id !== winId && !_state.windows[id].minimized) {
          w.shakeDetector.minimizedByShake.push(id);
          minimizeWindow(id);
        }
      });
      w.shakeDetector.shaken = true;
    }
  }

  // ─── Resize System ───────────────────────────────────────────────────
  function _setupResize(winId) {
    const w = _state.windows[winId];
    const handles = w.el.querySelectorAll('.resize-handle');

    handles.forEach(handle => {
      const dirs = handle.className.replace('resize-handle ', '');
      let isResizing = false;
      let startX, startY, startW, startH, startTX, startTY;

      function onStart(e) {
        if (w.maximized) return;
        isResizing = true;
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        startX = cx;
        startY = cy;

        const rect = w.el.getBoundingClientRect();
        startW = rect.width;
        startH = rect.height;
        startTX = gsap.getProperty(w.el, 'x') || 0;
        startTY = gsap.getProperty(w.el, 'y') || 0;

        w.el.style.willChange = 'width, height, transform';
        e.preventDefault();
        e.stopPropagation();
      }

      function onMove(e) {
        if (!isResizing) return;
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        const dx = cx - startX;
        const dy = cy - startY;

        let newW = startW;
        let newH = startH;
        let newTX = startTX;
        let newTY = startTY;

        if (dirs.includes('e')) newW = Math.max(300, startW + dx);
        if (dirs.includes('s')) newH = Math.max(200, startH + dy);
        if (dirs.includes('w')) {
          const candidate = startW - dx;
          if (candidate >= 300) {
            newW = candidate;
            newTX = startTX + dx;
          }
        }
        if (dirs.includes('n')) {
          const candidate = startH - dy;
          if (candidate >= 200) {
            newH = candidate;
            newTY = startTY + dy;
          }
        }

        w.el.style.width = newW + 'px';
        w.el.style.height = newH + 'px';
        gsap.set(w.el, { x: newTX, y: newTY });
      }

      function onEnd() {
        if (!isResizing) return;
        isResizing = false;
        w.el.style.willChange = '';
        _persistCurrentBounds(winId);
      }

      handle.addEventListener('mousedown', onStart);
      handle.addEventListener('touchstart', onStart, { passive: false });
      document.addEventListener('mousemove', onMove);
      document.addEventListener('touchmove', onMove, { passive: true });
      document.addEventListener('mouseup', onEnd);
      document.addEventListener('touchend', onEnd);

      w.resizeCleanups.push(() => {
        handle.removeEventListener('mousedown', onStart);
        handle.removeEventListener('touchstart', onStart);
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('mouseup', onEnd);
        document.removeEventListener('touchend', onEnd);
      });
    });
  }

  // ─── Virtual Desktops ────────────────────────────────────────────────
  function addDesktop() {
    if (_state.desktops.length >= 4) return;
    const id = _state.desktops.length;
    _state.desktops.push({ id, name: `Desktop ${id + 1}`, windowIds: [] });
    return id;
  }

  function switchDesktop(index) {
    if (index < 0 || index >= _state.desktops.length || index === _state.activeDesktop) return;

    const fromDesktop = _state.desktops[_state.activeDesktop];
    const toDesktop = _state.desktops[index];
    const direction = index > _state.activeDesktop ? -1 : 1;

    // Hide windows on current desktop with slide
    fromDesktop.windowIds.forEach(id => {
      const w = _state.windows[id];
      if (w && w.el) {
        gsap.to(w.el, {
          x: `+=${direction * _viewportW()}`,
          opacity: 0,
          duration: 0.3,
          ease: 'power2.in',
          onComplete: () => { w.el.style.display = 'none'; },
        });
      }
    });

    // Show windows on target desktop with slide from opposite
    toDesktop.windowIds.forEach(id => {
      const w = _state.windows[id];
      if (w && w.el && !w.minimized) {
        const origX = gsap.getProperty(w.el, 'x') || 0;
        w.el.style.display = '';
        gsap.fromTo(w.el,
          { x: origX + (-direction * _viewportW()), opacity: 0 },
          { x: origX, opacity: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 }
        );
      }
    });

    _state.activeDesktop = index;
  }

  function removeDesktop(index) {
    if (_state.desktops.length <= 1 || index < 0 || index >= _state.desktops.length) return;
    const desktop = _state.desktops[index];
    // Move windows to desktop 0
    desktop.windowIds.forEach(id => {
      _state.desktops[0].windowIds.push(id);
    });
    _state.desktops.splice(index, 1);
    // Re-index
    _state.desktops.forEach((d, i) => { d.id = i; d.name = `Desktop ${i + 1}`; });
    if (_state.activeDesktop >= _state.desktops.length) {
      switchDesktop(_state.desktops.length - 1);
    }
  }

  // ─── Task View (Win+Tab) ────────────────────────────────────────────
  function _showTaskView() {
    _hideTaskView();

    const overlay = document.createElement('div');
    overlay.id = 'task-view-overlay';
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      background: 'rgba(0,0,0,0.65)',
      backdropFilter: 'blur(20px)',
      zIndex: '100000',
      display: 'flex',
      flexDirection: 'column',
      padding: '20px',
      overflow: 'auto',
    });

    // Desktop strips at top
    const desktopStrip = document.createElement('div');
    Object.assign(desktopStrip.style, {
      display: 'flex',
      gap: '12px',
      justifyContent: 'center',
      marginBottom: '30px',
    });

    _state.desktops.forEach((d, i) => {
      const strip = document.createElement('div');
      Object.assign(strip.style, {
        padding: '8px 24px',
        background: i === _state.activeDesktop ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
        border: i === _state.activeDesktop ? '2px solid rgba(255,255,255,0.4)' : '1px solid rgba(255,255,255,0.15)',
        borderRadius: '8px',
        color: '#fff',
        fontSize: '14px',
        cursor: 'pointer',
        transition: 'background 0.15s',
      });
      strip.textContent = d.name;
      strip.addEventListener('click', () => {
        _hideTaskView();
        switchDesktop(i);
      });
      strip.addEventListener('mouseenter', () => { strip.style.background = 'rgba(255,255,255,0.25)'; });
      strip.addEventListener('mouseleave', () => { strip.style.background = i === _state.activeDesktop ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)'; });
      desktopStrip.appendChild(strip);
    });

    // New desktop button
    if (_state.desktops.length < 4) {
      const addBtn = document.createElement('div');
      Object.assign(addBtn.style, {
        padding: '8px 18px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px dashed rgba(255,255,255,0.3)',
        borderRadius: '8px',
        color: 'rgba(255,255,255,0.6)',
        fontSize: '14px',
        cursor: 'pointer',
      });
      addBtn.textContent = '+ New Desktop';
      addBtn.addEventListener('click', () => {
        addDesktop();
        _hideTaskView();
        _showTaskView();
      });
      desktopStrip.appendChild(addBtn);
    }

    overlay.appendChild(desktopStrip);

    // Window cards for current desktop
    const cardContainer = document.createElement('div');
    Object.assign(cardContainer.style, {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '20px',
      justifyContent: 'center',
      alignItems: 'center',
      flex: '1',
    });

    const currentDesktopWindows = _state.desktops[_state.activeDesktop].windowIds;
    currentDesktopWindows.forEach(id => {
      const w = _state.windows[id];
      if (!w) return;
      const appDef = apps[w.appId];
      const card = document.createElement('div');
      Object.assign(card.style, {
        width: '220px',
        height: '160px',
        background: 'rgba(255,255,255,0.08)',
        border: '1px solid rgba(255,255,255,0.15)',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'transform 0.2s, background 0.2s',
        color: '#fff',
        gap: '12px',
        position: 'relative',
      });
      card.innerHTML = `
        <span style="font-size:40px">${appDef ? appDef.icon : ''}</span>
        <span style="font-size:13px;opacity:0.9">${appDef ? appDef.name : w.appId}</span>
        ${w.minimized ? '<span style="font-size:10px;opacity:0.5;position:absolute;top:8px;right:10px">minimized</span>' : ''}
      `;
      card.addEventListener('mouseenter', () => { card.style.transform = 'scale(1.05)'; card.style.background = 'rgba(255,255,255,0.15)'; });
      card.addEventListener('mouseleave', () => { card.style.transform = 'scale(1)'; card.style.background = 'rgba(255,255,255,0.08)'; });
      card.addEventListener('click', () => {
        _hideTaskView();
        if (w.minimized) restoreWindow(id);
        else _bringToFront(id);
      });
      cardContainer.appendChild(card);
    });

    if (currentDesktopWindows.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:rgba(255,255,255,0.4);font-size:16px;';
      empty.textContent = 'No windows on this desktop';
      cardContainer.appendChild(empty);
    }

    overlay.appendChild(cardContainer);

    // Click background to close
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) _hideTaskView();
    });

    gsap.set(overlay, { opacity: 0 });
    document.body.appendChild(overlay);
    gsap.to(overlay, { opacity: 1, duration: 0.2 });
  }

  function _hideTaskView() {
    const el = document.getElementById('task-view-overlay');
    if (el) {
      gsap.to(el, { opacity: 0, duration: 0.15, onComplete: () => el.remove() });
    }
  }

  // ─── Alt+Tab Switcher ───────────────────────────────────────────────
  function _showAltTab() {
    const windowIds = Object.keys(_state.windows);
    if (windowIds.length < 2) return;

    _state.altTabActive = true;
    _state.altTabIndex = 0;

    // Find current focused
    const focusedId = _getFocusedWindowId();
    const currentIdx = windowIds.indexOf(focusedId);
    _state.altTabIndex = (currentIdx + 1) % windowIds.length;

    _renderAltTab(windowIds);
  }

  function _renderAltTab(windowIds) {
    let overlay = document.getElementById('alt-tab-overlay');
    if (overlay) overlay.remove();

    overlay = document.createElement('div');
    overlay.id = 'alt-tab-overlay';
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      background: 'rgba(0,0,0,0.5)',
      backdropFilter: 'blur(15px)',
      zIndex: '100001',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '12px',
      padding: '20px',
    });

    windowIds.forEach((id, i) => {
      const w = _state.windows[id];
      const appDef = apps[w.appId];
      const card = document.createElement('div');
      const isSelected = i === _state.altTabIndex;
      Object.assign(card.style, {
        width: '120px',
        height: '100px',
        background: isSelected ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)',
        border: isSelected ? '2px solid rgba(255,255,255,0.5)' : '1px solid rgba(255,255,255,0.1)',
        borderRadius: '10px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff',
        gap: '8px',
        transition: 'all 0.1s',
        transform: isSelected ? 'scale(1.08)' : 'scale(1)',
      });
      card.innerHTML = `<span style="font-size:30px">${appDef ? appDef.icon : ''}</span><span style="font-size:11px;opacity:0.8">${appDef ? appDef.name : w.appId}</span>`;
      overlay.appendChild(card);
    });

    document.body.appendChild(overlay);
  }

  function _cycleAltTab() {
    const windowIds = Object.keys(_state.windows);
    if (windowIds.length < 2) return;
    _state.altTabIndex = (_state.altTabIndex + 1) % windowIds.length;
    _renderAltTab(windowIds);
  }

  function _confirmAltTab() {
    _state.altTabActive = false;
    const windowIds = Object.keys(_state.windows);
    const selectedId = windowIds[_state.altTabIndex];

    const overlay = document.getElementById('alt-tab-overlay');
    if (overlay) overlay.remove();

    if (selectedId) {
      const w = _state.windows[selectedId];
      if (w.minimized) restoreWindow(selectedId);
      else _bringToFront(selectedId);
    }
  }

  // ─── Show / Hide Desktop ────────────────────────────────────────────
  function _toggleShowDesktop() {
    if (_state.desktopShown) {
      // Restore all
      Object.entries(_state.savedMinimizedState).forEach(([id, wasMinimized]) => {
        if (!wasMinimized && _state.windows[id]) {
          restoreWindow(id);
        }
      });
      _state.savedMinimizedState = {};
      _state.desktopShown = false;
    } else {
      // Save state and minimize all
      _state.savedMinimizedState = {};
      Object.keys(_state.windows).forEach(id => {
        _state.savedMinimizedState[id] = _state.windows[id].minimized;
        if (!_state.windows[id].minimized) minimizeWindow(id);
      });
      _state.desktopShown = true;
    }
  }

  // ─── Run Dialog (Win+R) ─────────────────────────────────────────────
  function _showRunDialog() {
    if (_state.runDialogOpen) { _hideRunDialog(); return; }
    _state.runDialogOpen = true;

    const overlay = document.createElement('div');
    overlay.id = 'run-dialog-overlay';
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      background: 'rgba(0,0,0,0.3)',
      zIndex: '100002',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    });

    const dialog = document.createElement('div');
    Object.assign(dialog.style, {
      width: '420px',
      maxWidth: '90vw',
      background: 'rgba(30,30,40,0.85)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.15)',
      borderRadius: '16px',
      padding: '24px',
      boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      color: '#fff',
    });

    const appNames = Object.entries(apps).map(([id, a]) => ({ id, name: a.name, icon: a.icon }));

    dialog.innerHTML = `
      <div style="font-size:14px;opacity:0.7;margin-bottom:12px">Type the name of an app to open it</div>
      <div style="position:relative">
        <input id="run-dialog-input" type="text" autocomplete="off" placeholder="Search apps..."
          style="width:100%;padding:10px 14px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.2);border-radius:8px;color:#fff;font-size:15px;outline:none;box-sizing:border-box" />
        <div id="run-dialog-suggestions" style="position:absolute;top:100%;left:0;right:0;max-height:200px;overflow-y:auto;background:rgba(30,30,40,0.95);border-radius:0 0 8px 8px;display:none"></div>
      </div>
      <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px">
        <button id="run-dialog-cancel" style="padding:6px 16px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#fff;cursor:pointer;font-size:13px">Cancel</button>
        <button id="run-dialog-ok" style="padding:6px 16px;background:rgba(100,149,237,0.6);border:1px solid rgba(100,149,237,0.4);border-radius:6px;color:#fff;cursor:pointer;font-size:13px">Run</button>
      </div>
    `;

    overlay.appendChild(dialog);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) _hideRunDialog(); });

    gsap.set(dialog, { scale: 0.9, opacity: 0 });
    document.body.appendChild(overlay);
    gsap.to(dialog, { scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(1.7)' });

    const input = document.getElementById('run-dialog-input');
    const suggestions = document.getElementById('run-dialog-suggestions');

    input.focus();

    // Populate history
    let selectedSuggestion = -1;

    function updateSuggestions() {
      const q = input.value.toLowerCase().trim();
      suggestions.innerHTML = '';
      selectedSuggestion = -1;

      let matches = [];
      if (q.length > 0) {
        matches = appNames.filter(a => a.name.toLowerCase().includes(q) || a.id.includes(q));
      } else {
        // Show recent
        matches = _state.runHistory
          .map(id => appNames.find(a => a.id === id))
          .filter(Boolean)
          .slice(0, 5);
      }

      if (matches.length === 0) { suggestions.style.display = 'none'; return; }
      suggestions.style.display = 'block';

      matches.forEach((m, i) => {
        const item = document.createElement('div');
        Object.assign(item.style, {
          padding: '8px 14px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '14px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
        });
        item.innerHTML = `<span>${m.icon}</span><span>${m.name}</span>`;
        item.addEventListener('mouseenter', () => {
          suggestions.querySelectorAll('div').forEach(d => d.style.background = '');
          item.style.background = 'rgba(255,255,255,0.1)';
          selectedSuggestion = i;
        });
        item.addEventListener('click', () => _runApp(m.id));
        suggestions.appendChild(item);
      });
    }

    function _runApp(appId) {
      // Add to history
      _state.runHistory = _state.runHistory.filter(id => id !== appId);
      _state.runHistory.unshift(appId);
      _state.runHistory = _state.runHistory.slice(0, 10);
      localStorage.setItem('rastaman-run-history', JSON.stringify(_state.runHistory));

      _hideRunDialog();
      openApp(appId);
    }

    input.addEventListener('input', updateSuggestions);

    input.addEventListener('keydown', (e) => {
      const items = suggestions.querySelectorAll('div');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedSuggestion = Math.min(selectedSuggestion + 1, items.length - 1);
        items.forEach((it, i) => it.style.background = i === selectedSuggestion ? 'rgba(255,255,255,0.1)' : '');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedSuggestion = Math.max(selectedSuggestion - 1, 0);
        items.forEach((it, i) => it.style.background = i === selectedSuggestion ? 'rgba(255,255,255,0.1)' : '');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const matchedApps = appNames.filter(a => {
          const q = input.value.toLowerCase().trim();
          return a.name.toLowerCase().includes(q) || a.id.includes(q);
        });
        if (selectedSuggestion >= 0 && selectedSuggestion < matchedApps.length) {
          _runApp(matchedApps[selectedSuggestion].id);
        } else if (matchedApps.length > 0) {
          _runApp(matchedApps[0].id);
        }
      } else if (e.key === 'Escape') {
        _hideRunDialog();
      }
    });

    document.getElementById('run-dialog-cancel').addEventListener('click', _hideRunDialog);
    document.getElementById('run-dialog-ok').addEventListener('click', () => {
      const q = input.value.toLowerCase().trim();
      const match = appNames.find(a => a.name.toLowerCase().includes(q) || a.id.includes(q));
      if (match) _runApp(match.id);
    });

    updateSuggestions();
    _state.runDialogEl = overlay;
  }

  function _hideRunDialog() {
    _state.runDialogOpen = false;
    const el = document.getElementById('run-dialog-overlay');
    if (el) {
      gsap.to(el.querySelector('div > div') || el, {
        scale: 0.9,
        opacity: 0,
        duration: 0.15,
        onComplete: () => el.remove(),
      });
    }
  }

  // ─── Lock Screen ─────────────────────────────────────────────────────
  function lockScreen() {
    const lock = document.getElementById('lock-screen');
    if (!lock) return;

    lock.classList.remove('hidden');
    gsap.fromTo(lock, { y: '-100%' }, { y: '0%', duration: 0.4, ease: 'power2.out' });

    _updateLockClock();
    _state.lockClockInterval = setInterval(_updateLockClock, 1000);

    const unlock = (e) => {
      // If user system has password, show prompt
      if (typeof UserSystem !== 'undefined' && UserSystem.currentUser && UserSystem.requiresPassword) {
        _showLockPasswordPrompt(lock, unlock);
        return;
      }
      _unlockScreen(lock);
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
    };

    setTimeout(() => {
      document.addEventListener('click', unlock, { once: false });
      document.addEventListener('keydown', unlock, { once: false });
    }, 200);
  }

  function _showLockPasswordPrompt(lock, unlockFn) {
    // Simple password prompt - for now just unlock
    _unlockScreen(lock);
    document.removeEventListener('click', unlockFn);
    document.removeEventListener('keydown', unlockFn);
  }

  function _unlockScreen(lock) {
    if (_state.lockClockInterval) {
      clearInterval(_state.lockClockInterval);
      _state.lockClockInterval = null;
    }

    gsap.to(lock, {
      y: '-100%',
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () => {
        lock.classList.add('hidden');
        gsap.set(lock, { y: '0%' });
      }
    });
  }

  function _updateLockClock() {
    const timeEl = document.getElementById('lock-time');
    const dateEl = document.getElementById('lock-date');
    if (!timeEl) return;
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    dateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  // ─── Keyboard Shortcuts ─────────────────────────────────────────────
  function _setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      const isInput = _isInputFocused();
      const meta = e.metaKey;
      const ctrl = e.ctrlKey;
      const alt = e.altKey;
      const shift = e.shiftKey;
      const key = e.key;

      // ── Alt+Tab: window switcher ──
      if (alt && key === 'Tab') {
        e.preventDefault();
        if (_state.altTabActive) {
          _cycleAltTab();
        } else {
          _showAltTab();
        }
        return;
      }

      // ── Alt+F4: close focused window ──
      if (alt && key === 'F4') {
        e.preventDefault();
        const fid = _getFocusedWindowId();
        if (fid) closeWindow(fid);
        return;
      }

      // ── Win+Up: maximize ──
      if (meta && key === 'ArrowUp') {
        e.preventDefault();
        const fid = _getFocusedWindowId();
        if (fid) {
          const w = _state.windows[fid];
          if (w && !w.maximized) _maximizeWindow(fid);
        }
        return;
      }

      // ── Win+Down: restore or minimize ──
      if (meta && key === 'ArrowDown') {
        e.preventDefault();
        const fid = _getFocusedWindowId();
        if (fid) {
          const w = _state.windows[fid];
          if (w) {
            if (w.maximized) _restoreFromMaximize(fid);
            else if (!w.minimized) minimizeWindow(fid);
          }
        }
        return;
      }

      // ── Win+Left: snap left ──
      if (meta && key === 'ArrowLeft' && !ctrl) {
        e.preventDefault();
        const fid = _getFocusedWindowId();
        if (fid) _snapWindowKeyboard(fid, 'left');
        return;
      }

      // ── Win+Right: snap right ──
      if (meta && key === 'ArrowRight' && !ctrl) {
        e.preventDefault();
        const fid = _getFocusedWindowId();
        if (fid) _snapWindowKeyboard(fid, 'right');
        return;
      }

      // ── Win+D: show/hide desktop ──
      if (meta && key.toLowerCase() === 'd') {
        e.preventDefault();
        _toggleShowDesktop();
        return;
      }

      // ── Win+E: file manager ──
      if (meta && key.toLowerCase() === 'e') {
        e.preventDefault();
        openApp('file-manager');
        return;
      }

      // ── Win+R: run dialog ──
      if (meta && key.toLowerCase() === 'r') {
        e.preventDefault();
        _showRunDialog();
        return;
      }

      // ── Win+L: lock screen ──
      if (meta && key.toLowerCase() === 'l') {
        e.preventDefault();
        lockScreen();
        return;
      }

      // ── Win+N: notification centre ──
      if (meta && key.toLowerCase() === 'n') {
        e.preventDefault();
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.togglePanel) {
          NotificationSystem.togglePanel();
        }
        return;
      }

      // ── Win+V: clipboard manager ──
      if (meta && key.toLowerCase() === 'v' && !isInput) {
        e.preventDefault();
        if (typeof ClipboardManager !== 'undefined' && ClipboardManager.toggle) {
          ClipboardManager.toggle();
        }
        return;
      }

      // ── Win+Tab: task view ──
      if (meta && key === 'Tab') {
        e.preventDefault();
        _showTaskView();
        return;
      }

      // ── Win+Ctrl+Left/Right: switch virtual desktop ──
      if (meta && ctrl && key === 'ArrowLeft') {
        e.preventDefault();
        if (_state.activeDesktop > 0) switchDesktop(_state.activeDesktop - 1);
        return;
      }
      if (meta && ctrl && key === 'ArrowRight') {
        e.preventDefault();
        if (_state.activeDesktop < _state.desktops.length - 1) {
          switchDesktop(_state.activeDesktop + 1);
        } else if (_state.desktops.length < 4) {
          addDesktop();
          switchDesktop(_state.desktops.length - 1);
        }
        return;
      }

      // ── Ctrl+Alt+Delete: task manager ──
      if (ctrl && alt && key === 'Delete') {
        e.preventDefault();
        openApp('task-manager');
        return;
      }

      // ── Ctrl+Shift+Escape: task manager ──
      if (ctrl && shift && key === 'Escape') {
        e.preventDefault();
        openApp('task-manager');
        return;
      }

      // ── F11: fullscreen ──
      if (key === 'F11') {
        e.preventDefault();
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        else document.exitFullscreen().catch(() => {});
        return;
      }

      // ── ?: shortcuts modal ──
      if (key === '?' && !isInput) {
        const modal = document.getElementById('shortcuts-modal');
        if (modal) modal.classList.toggle('hidden');
        return;
      }

      // ── Meta key alone: start menu ──
      // Handled on keyup below

      // ── Escape: close overlays ──
      if (key === 'Escape') {
        if (_state.runDialogOpen) { _hideRunDialog(); return; }
        if (_state.altTabActive) { _confirmAltTab(); return; }
        _hideTaskView();
        _hideSnapAssist();
        if (typeof ContextMenu !== 'undefined') ContextMenu.hide();
        const modal = document.getElementById('shortcuts-modal');
        if (modal && !modal.classList.contains('hidden')) modal.classList.add('hidden');
        return;
      }

      // ── Legacy shortcuts ──
      if (ctrl && alt && key.toLowerCase() === 't') { e.preventDefault(); openApp('terminal'); return; }
      if (ctrl && alt && key.toLowerCase() === 'c') { e.preventDefault(); openApp('city'); return; }
      if (ctrl && alt && key.toLowerCase() === 'p') { e.preventDefault(); openApp('portfolio'); return; }
      if (ctrl && alt && key.toLowerCase() === 'f') { e.preventDefault(); openApp('file-manager'); return; }
      if (ctrl && alt && key.toLowerCase() === 's') { e.preventDefault(); openApp('settings'); return; }
      if (ctrl && shift && key === 'T') { e.preventDefault(); if (typeof ThemeSystem !== 'undefined') ThemeSystem.cycle(); return; }
    });

    // Alt release confirms alt-tab
    document.addEventListener('keyup', (e) => {
      if (e.key === 'Alt' && _state.altTabActive) {
        _confirmAltTab();
      }
      // Meta key alone = start menu
      if (e.key === 'Meta') {
        // Only toggle if no other key was pressed with it
        // We rely on the browser not firing keyup for meta+X combos that we prevented
        if (typeof Taskbar !== 'undefined') Taskbar.toggleStartMenu();
      }
    });
  }

  // ─── Desktop Icons ───────────────────────────────────────────────────
  function _isMobile() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768;
  }

  function _setupDesktopIcons() {
    document.querySelectorAll('.desktop-icon').forEach(icon => {
      if (_isMobile()) {
        // Single tap on mobile
        icon.addEventListener('click', () => {
          const appId = icon.dataset.app;
          if (appId) openApp(appId);
        });
      } else {
        // Double-click on desktop
        let clicks = 0;
        icon.addEventListener('click', () => {
          clicks++;
          if (clicks === 1) {
            setTimeout(() => { clicks = 0; }, 400);
          }
          if (clicks >= 2) {
            clicks = 0;
            const appId = icon.dataset.app;
            if (appId) openApp(appId);
          }
        });
      }
    });
  }

  // ─── Desktop Drag & Drop ─────────────────────────────────────────────
  function _setupDragDrop() {
    const desktop = document.getElementById('desktop');
    if (!desktop) return;

    desktop.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    desktop.addEventListener('drop', async (e) => {
      e.preventDefault();
      const files = e.dataTransfer.files;
      for (const file of files) {
        const reader = new FileReader();
        reader.onload = async (ev) => {
          const content = ev.target.result;
          if (typeof VFS !== 'undefined') {
            await VFS.createFile(`/home/rastaman/Desktop/${file.name}`, content);
          }
          if (typeof NotificationSystem !== 'undefined') {
            NotificationSystem.success('File Dropped', `${file.name} saved to Desktop`);
          }
        };
        if (file.type.startsWith('text/') || file.type === 'application/json') {
          reader.readAsText(file);
        } else {
          reader.readAsDataURL(file);
        }
      }
    });
  }

  // ─── Initialization ─────────────────────────────────────────────────
  function init() {
    _state.container = document.getElementById('windows-container');
    _openDB();
    _setupDesktopIcons();
    _setupKeyboardShortcuts();
    _setupDragDrop();
    _createSnapPreview();
  }

  // ─── Process Management (for task manager) ───────────────────────────
  function getRunningApps() {
    return Object.values(_state.windows).map(w => ({
      pid: w.pid,
      name: apps[w.appId] ? apps[w.appId].name : w.appId,
      appId: w.appId,
      winId: w.id,
      minimized: w.minimized,
      maximized: w.maximized,
    }));
  }

  function killProcess(pid) {
    const winId = Object.keys(_state.windows).find(id => _state.windows[id].pid === pid);
    if (winId) closeWindow(winId);
  }

  // ─── Public API ──────────────────────────────────────────────────────
  return {
    // Expose apps for Taskbar and other modules
    get apps() { return apps; },
    get windows() { return _state.windows; },
    get desktops() { return _state.desktops; },
    get activeDesktop() { return _state.activeDesktop; },

    init,
    openApp,
    closeWindow,
    minimizeWindow,
    restoreWindow,
    maximizeWindow: _maximizeWindow,
    lockScreen,
    getRunningApps,
    killProcess,
    switchDesktop,
    addDesktop,
    removeDesktop,

    // Internal methods exposed for Taskbar compatibility
    _bringToFront: _bringToFront,
    _cycleWindows() {
      const ids = Object.keys(_state.windows).filter(id => !_state.windows[id].minimized);
      if (ids.length < 2) return;
      const currentFocused = _getFocusedWindowId();
      const idx = ids.indexOf(currentFocused);
      const nextId = ids[(idx + 1) % ids.length];
      _bringToFront(nextId);
    },

    minimizeAll() {
      Object.keys(_state.windows).forEach(id => {
        if (!_state.windows[id].minimized) minimizeWindow(id);
      });
    },

    // For external access
    showRunDialog: _showRunDialog,
    showTaskView: _showTaskView,
    toggleShowDesktop: _toggleShowDesktop,
  };
})();

// App Registry - apps register themselves here
window.AppRegistry = window.AppRegistry || {};
