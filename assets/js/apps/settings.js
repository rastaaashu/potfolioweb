// Settings App
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry['settings'] = {
  init(bodyEl, winId) {
    const sections = {
      appearance: this._buildAppearance(),
      sound: this._buildSound(),
      system: this._buildSystem(),
      about: this._buildAbout()
    };

    bodyEl.innerHTML = `
      <div class="settings-app">
        <div class="settings-sidebar">
          <div class="settings-nav-item active" data-section="appearance">Appearance</div>
          <div class="settings-nav-item" data-section="sound">Sound</div>
          <div class="settings-nav-item" data-section="system">System</div>
          <div class="settings-nav-item" data-section="about">About</div>
        </div>
        <div class="settings-content" id="settings-content-${winId}">
          ${sections.appearance}
        </div>
      </div>
    `;

    const container = bodyEl.querySelector('.settings-app');
    const content = bodyEl.querySelector(`#settings-content-${winId}`);
    const navItems = bodyEl.querySelectorAll('.settings-nav-item');

    // Sidebar navigation
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        navItems.forEach(n => n.classList.remove('active'));
        item.classList.add('active');
        const section = item.dataset.section;
        content.innerHTML = sections[section];
        this._bindControls(content, winId);
      });
    });

    this._bindControls(content, winId);
    this._injectStyles();
  },

  _buildAppearance() {
    const currentTheme = typeof ThemeSystem !== 'undefined' ? ThemeSystem.current : 'dark';
    const themes = ['dark', 'matrix', 'rasta', 'light', 'cyberpunk'];
    const animSpeed = localStorage.getItem('rastaman-anim-speed') || 'normal';
    const fontSize = localStorage.getItem('rastaman-font-size') || 'medium';

    return `
      <div class="settings-group">
        <h3>Theme</h3>
        <div class="setting-row">
          <div>
            <div class="setting-label">Color Theme</div>
            <div class="setting-desc">Choose the visual style for your desktop</div>
          </div>
          <div class="setting-control">
            <select id="setting-theme">
              ${themes.map(t => `<option value="${t}" ${t === currentTheme ? 'selected' : ''}>${t.charAt(0).toUpperCase() + t.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <div class="settings-group">
        <h3>Display</h3>
        <div class="setting-row">
          <div>
            <div class="setting-label">Animations</div>
            <div class="setting-desc">Enable or disable UI animations</div>
          </div>
          <div class="setting-control">
            <div class="toggle ${animSpeed === 'none' ? '' : 'active'}" id="setting-animations">
              <div class="toggle-knob"></div>
            </div>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-label">Font Size</div>
            <div class="setting-desc">Adjust the base font size across the OS</div>
          </div>
          <div class="setting-control">
            <select id="setting-font-size">
              <option value="small" ${fontSize === 'small' ? 'selected' : ''}>Small</option>
              <option value="medium" ${fontSize === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="large" ${fontSize === 'large' ? 'selected' : ''}>Large</option>
            </select>
          </div>
        </div>
      </div>
    `;
  },

  _buildSound() {
    const soundEnabled = typeof SoundSystem !== 'undefined' ? SoundSystem.enabled : true;
    const volume = typeof SoundSystem !== 'undefined' ? SoundSystem.volume : 0.3;
    const bootSound = localStorage.getItem('rastaman-boot-sound') !== 'false';

    return `
      <div class="settings-group">
        <h3>Audio</h3>
        <div class="setting-row">
          <div>
            <div class="setting-label">UI Sounds</div>
            <div class="setting-desc">Play sounds for clicks, notifications, and window actions</div>
          </div>
          <div class="setting-control">
            <div class="toggle ${soundEnabled ? 'active' : ''}" id="setting-ui-sounds">
              <div class="toggle-knob"></div>
            </div>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-label">Volume</div>
            <div class="setting-desc">Master volume level</div>
          </div>
          <div class="setting-control">
            <input type="range" id="setting-volume" min="0" max="1" step="0.05" value="${volume}">
            <span id="setting-volume-label">${Math.round(volume * 100)}%</span>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-label">Boot Sound</div>
            <div class="setting-desc">Play startup jingle when the OS boots</div>
          </div>
          <div class="setting-control">
            <div class="toggle ${bootSound ? 'active' : ''}" id="setting-boot-sound">
              <div class="toggle-knob"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  _buildSystem() {
    return `
      <div class="settings-group">
        <h3>Data</h3>
        <div class="setting-row">
          <div>
            <div class="setting-label">Clear All Data</div>
            <div class="setting-desc">Reset the virtual filesystem and all saved preferences. This cannot be undone.</div>
          </div>
          <div class="setting-control">
            <button id="setting-clear-data" style="padding:8px 16px;background:var(--accent-danger,#e74c3c);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;">Clear All</button>
          </div>
        </div>
      </div>
      <div class="settings-group">
        <h3>Shortcuts</h3>
        <div class="setting-row">
          <div>
            <div class="setting-label">Keyboard Shortcuts</div>
            <div class="setting-desc">View all available keyboard shortcuts</div>
          </div>
          <div class="setting-control">
            <button id="setting-shortcuts" style="padding:8px 16px;background:var(--accent-primary,#3498db);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;">View</button>
          </div>
        </div>
      </div>
    `;
  },

  _buildAbout() {
    return `
      <div class="settings-group">
        <h3>RastamanOS</h3>
        <div class="setting-row" style="flex-direction:column;align-items:flex-start;gap:12px;">
          <div style="font-size:2em;font-weight:700;letter-spacing:-1px;">RastamanOS <span style="font-size:0.5em;opacity:0.6;">v1.0</span></div>
          <div class="setting-desc">A browser-based portfolio operating system.</div>
          <div style="display:flex;flex-direction:column;gap:6px;opacity:0.7;font-size:0.85em;margin-top:8px;">
            <div><strong>Version:</strong> 1.0.0</div>
            <div><strong>Build:</strong> ${Date.now().toString(36).toUpperCase()}</div>
            <div><strong>Kernel:</strong> RastaKernel 1.0</div>
            <div><strong>Platform:</strong> ${navigator.platform || 'Web Browser'}</div>
            <div><strong>User Agent:</strong> ${navigator.userAgent.split(' ').slice(-1)[0]}</div>
          </div>
        </div>
      </div>
    `;
  },

  _bindControls(container, winId) {
    // Theme select
    const themeSelect = container.querySelector('#setting-theme');
    if (themeSelect) {
      themeSelect.addEventListener('change', () => {
        if (typeof ThemeSystem !== 'undefined') {
          ThemeSystem.apply(themeSelect.value);
        }
      });
    }

    // Animation toggle
    const animToggle = container.querySelector('#setting-animations');
    if (animToggle) {
      animToggle.addEventListener('click', () => {
        animToggle.classList.toggle('active');
        const enabled = animToggle.classList.contains('active');
        const speed = enabled ? 'normal' : 'none';
        localStorage.setItem('rastaman-anim-speed', speed);
        document.documentElement.style.setProperty('--animation-speed', enabled ? '1' : '0');
      });
    }

    // Font size select
    const fontSelect = container.querySelector('#setting-font-size');
    if (fontSelect) {
      fontSelect.addEventListener('change', () => {
        const sizes = { small: '13px', medium: '15px', large: '17px' };
        localStorage.setItem('rastaman-font-size', fontSelect.value);
        document.documentElement.style.fontSize = sizes[fontSelect.value] || '15px';
      });
    }

    // UI sounds toggle
    const soundToggle = container.querySelector('#setting-ui-sounds');
    if (soundToggle) {
      soundToggle.addEventListener('click', () => {
        soundToggle.classList.toggle('active');
        if (typeof SoundSystem !== 'undefined') {
          SoundSystem.enabled = soundToggle.classList.contains('active');
          SoundSystem.saveSettings();
        }
      });
    }

    // Volume slider
    const volumeSlider = container.querySelector('#setting-volume');
    const volumeLabel = container.querySelector('#setting-volume-label');
    if (volumeSlider) {
      volumeSlider.addEventListener('input', () => {
        const v = parseFloat(volumeSlider.value);
        if (volumeLabel) volumeLabel.textContent = Math.round(v * 100) + '%';
        if (typeof SoundSystem !== 'undefined') {
          SoundSystem.setVolume(v);
          SoundSystem.saveSettings();
        }
      });
    }

    // Boot sound toggle
    const bootToggle = container.querySelector('#setting-boot-sound');
    if (bootToggle) {
      bootToggle.addEventListener('click', () => {
        bootToggle.classList.toggle('active');
        localStorage.setItem('rastaman-boot-sound', bootToggle.classList.contains('active'));
      });
    }

    // Clear all data
    const clearBtn = container.querySelector('#setting-clear-data');
    if (clearBtn) {
      clearBtn.addEventListener('click', async () => {
        if (!confirm('This will erase all saved data and reset the OS. Continue?')) return;
        try {
          if (typeof VFS !== 'undefined') await VFS.clearAll();
          localStorage.clear();
          if (typeof NotificationSystem !== 'undefined') {
            NotificationSystem.success('Data Cleared', 'All data has been erased. Reloading...');
          }
          setTimeout(() => location.reload(), 1500);
        } catch (e) {
          console.error('Failed to clear data:', e);
        }
      });
    }

    // Shortcuts button
    const shortcutsBtn = container.querySelector('#setting-shortcuts');
    if (shortcutsBtn) {
      shortcutsBtn.addEventListener('click', () => {
        const modal = document.getElementById('shortcuts-modal');
        if (modal) modal.classList.toggle('hidden');
      });
    }
  },

  _stylesInjected: false,
  _injectStyles() {
    if (this._stylesInjected) return;
    this._stylesInjected = true;

    const style = document.createElement('style');
    style.textContent = `
      .settings-app {
        display: flex;
        height: 100%;
        background: var(--window-bg, #1a1a2e);
        color: var(--text-primary, #e0e0e0);
        font-family: inherit;
        overflow: hidden;
      }
      .settings-sidebar {
        width: 180px;
        min-width: 180px;
        background: var(--sidebar-bg, rgba(0,0,0,0.3));
        border-right: 1px solid var(--border-color, rgba(255,255,255,0.08));
        padding: 12px 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .settings-nav-item {
        padding: 10px 20px;
        cursor: pointer;
        font-size: 0.9em;
        transition: background 0.15s, color 0.15s;
        border-left: 3px solid transparent;
        color: var(--text-secondary, #aaa);
      }
      .settings-nav-item:hover {
        background: rgba(255,255,255,0.05);
        color: var(--text-primary, #e0e0e0);
      }
      .settings-nav-item.active {
        background: rgba(255,255,255,0.08);
        border-left-color: var(--accent-primary, #3498db);
        color: var(--text-primary, #fff);
        font-weight: 600;
      }
      .settings-content {
        flex: 1;
        padding: 24px 28px;
        overflow-y: auto;
      }
      .settings-group {
        margin-bottom: 28px;
      }
      .settings-group h3 {
        margin: 0 0 14px 0;
        font-size: 0.8em;
        text-transform: uppercase;
        letter-spacing: 1.5px;
        opacity: 0.5;
        font-weight: 600;
      }
      .setting-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 0;
        border-bottom: 1px solid rgba(255,255,255,0.05);
        gap: 16px;
      }
      .setting-row:last-child { border-bottom: none; }
      .setting-label {
        font-weight: 600;
        font-size: 0.95em;
        margin-bottom: 3px;
      }
      .setting-desc {
        font-size: 0.8em;
        opacity: 0.5;
        line-height: 1.4;
      }
      .setting-control {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .setting-control select {
        padding: 6px 12px;
        border-radius: 6px;
        border: 1px solid rgba(255,255,255,0.15);
        background: rgba(255,255,255,0.08);
        color: inherit;
        font-size: 0.9em;
        cursor: pointer;
        outline: none;
      }
      .setting-control select:focus {
        border-color: var(--accent-primary, #3498db);
      }
      .setting-control input[type="range"] {
        width: 120px;
        accent-color: var(--accent-primary, #3498db);
      }
      .toggle {
        width: 44px;
        height: 24px;
        border-radius: 12px;
        background: rgba(255,255,255,0.15);
        cursor: pointer;
        position: relative;
        transition: background 0.2s;
        flex-shrink: 0;
      }
      .toggle.active {
        background: var(--accent-primary, #3498db);
      }
      .toggle .toggle-knob {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        position: absolute;
        top: 3px;
        left: 3px;
        transition: transform 0.2s;
        box-shadow: 0 1px 3px rgba(0,0,0,0.3);
      }
      .toggle.active .toggle-knob {
        transform: translateX(20px);
      }

      @media (max-width: 600px) {
        .settings-sidebar {
          width: 60px;
          min-width: 60px;
        }
        .settings-nav-item {
          padding: 10px 8px;
          font-size: 0.75em;
          text-align: center;
        }
        .settings-content {
          padding: 16px;
        }
        .setting-row {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    `;
    document.head.appendChild(style);
  },

  destroy(winId) {
    // No persistent cleanup needed
  }
};
