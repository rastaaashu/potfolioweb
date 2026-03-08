// Taskbar System
const Taskbar = {
  appsContainer: null,
  clockEl: null,
  startMenuEl: null,
  startMenuOpen: false,
  clockInterval: null,

  init() {
    this.appsContainer = document.getElementById('taskbar-apps');
    this.clockEl = document.getElementById('taskbar-clock');
    this.startMenuEl = document.getElementById('start-menu');

    this._startClock();
    this._setupStartButton();
    this._setupStartMenu();
    this._setupSystemTray();
    this._animateBattery();
  },

  _startClock() {
    const update = () => {
      const now = new Date();
      this.clockEl.textContent = now.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
      });
    };
    update();
    this.clockInterval = setInterval(update, 1000);
  },

  _setupStartButton() {
    const btn = document.getElementById('start-button');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleStartMenu();
    });

    document.addEventListener('click', (e) => {
      if (this.startMenuOpen && !e.target.closest('#start-menu') && !e.target.closest('#start-button')) {
        this.closeStartMenu();
      }
    });
  },

  _setupStartMenu() {
    const grid = document.getElementById('start-app-grid');
    Object.entries(Kernel.apps).forEach(([id, app]) => {
      const item = document.createElement('div');
      item.className = 'start-app-item';
      item.innerHTML = `<span class="app-icon">${app.icon}</span><span class="app-name">${app.name}</span>`;
      item.addEventListener('click', () => {
        Kernel.openApp(id);
        this.closeStartMenu();
      });
      grid.appendChild(item);
    });

    // Search
    const searchInput = document.getElementById('start-search-input');
    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      grid.querySelectorAll('.start-app-item').forEach(item => {
        const name = item.querySelector('.app-name').textContent.toLowerCase();
        item.style.display = name.includes(q) ? '' : 'none';
      });
    });

    // Footer actions
    document.querySelectorAll('.start-action').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        this.closeStartMenu();
        switch (action) {
          case 'lock': Kernel.lockScreen(); break;
          case 'settings': Kernel.openApp('settings'); break;
          case 'restart': Boot.restart(); break;
          case 'shutdown': Boot.shutdown(); break;
          case 'sleep': Boot.sleep(); break;
        }
      });
    });
  },

  _setupSystemTray() {
    // Theme toggle
    document.getElementById('tray-theme').addEventListener('click', () => {
      ThemeSystem.cycle();
    });

    // Notifications bell
    document.getElementById('tray-notifications').addEventListener('click', () => {
      if (NotificationSystem.history.length === 0) {
        NotificationSystem.info('Notifications', 'No new notifications');
      } else {
        const last = NotificationSystem.history[NotificationSystem.history.length - 1];
        NotificationSystem.info('Latest', last.message);
      }
    });

    // Volume
    document.getElementById('tray-volume').addEventListener('click', (e) => {
      SoundSystem.enabled = !SoundSystem.enabled;
      SoundSystem.saveSettings();
      e.target.textContent = SoundSystem.enabled ? '\uD83D\uDD0A' : '\uD83D\uDD07';
      NotificationSystem.info('Sound', SoundSystem.enabled ? 'Sound enabled' : 'Sound muted');
    });
  },

  _animateBattery() {
    const bat = document.getElementById('tray-battery');
    let level = 87;
    const update = () => {
      level = Math.max(10, level - Math.random() * 0.5);
      bat.textContent = level > 50 ? '\uD83D\uDD0B' : '\uD83E\uDEAB';
      bat.title = `Battery: ${Math.round(level)}%`;
    };
    update();
    setInterval(update, 30000);
  },

  toggleStartMenu() {
    if (this.startMenuOpen) {
      this.closeStartMenu();
    } else {
      this.openStartMenu();
    }
  },

  openStartMenu() {
    this.startMenuEl.classList.remove('hidden');
    this.startMenuOpen = true;
    document.getElementById('start-search-input').focus();
  },

  closeStartMenu() {
    this.startMenuEl.classList.add('hidden');
    this.startMenuOpen = false;
  },

  addApp(winId, appId, appDef) {
    const btn = document.createElement('button');
    btn.className = 'taskbar-app active';
    btn.id = `taskbar-${winId}`;
    btn.innerHTML = `<span class="taskbar-app-icon">${appDef.icon}</span><span>${appDef.name}</span>`;
    btn.addEventListener('click', () => {
      const w = Kernel.windows[winId];
      if (!w) return;
      if (w.minimized) {
        Kernel.restoreWindow(winId);
      } else if (w.el.classList.contains('focused')) {
        Kernel.minimizeWindow(winId);
      } else {
        Kernel._bringToFront(winId);
      }
    });
    this.appsContainer.appendChild(btn);
  },

  removeApp(winId) {
    const btn = document.getElementById(`taskbar-${winId}`);
    if (btn) btn.remove();
  },

  setActive(winId) {
    this.appsContainer.querySelectorAll('.taskbar-app').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`taskbar-${winId}`);
    if (btn) btn.classList.add('active');
  },

  setMinimized(winId, minimized) {
    const btn = document.getElementById(`taskbar-${winId}`);
    if (btn) {
      btn.classList.toggle('active', !minimized);
    }
  }
};
