// ============================================================
// RastamanOS Boot Sequence
// ============================================================
const Boot = {
  _skipped: false,
  _skipHandler: null,
  _sleepOverlay: null,

  async start() {
    // Init user system first
    await UserSystem.init();

    // Check for remember-me auto-login
    const rememberedUser = UserSystem.getRememberedUser();
    const currentUser = UserSystem.getCurrentUser();
    if (currentUser && rememberedUser) {
      // Auto-login: skip boot, go straight to desktop
      this._hideBoot();
      this._initDesktop(currentUser);
      return;
    }

    // Run boot sequence
    await this._runBoot();
  },

  // ── Full Boot Sequence ────────────────────────────────────
  async _runBoot() {
    const bootScreen = document.getElementById('boot-screen');
    const bootLog = document.getElementById('boot-log');
    const progressBar = document.getElementById('boot-progress-bar');

    // Clear previous
    bootLog.innerHTML = '';
    progressBar.style.width = '0%';
    bootScreen.style.display = 'flex';
    bootScreen.style.opacity = '1';

    // Skip on keypress or tap
    this._skipped = false;
    this._skipHandler = () => {
      if (!this._skipped) {
        this._skipped = true;
        this._afterBoot();
      }
    };
    document.addEventListener('keydown', this._skipHandler, { once: true });
    document.addEventListener('touchstart', this._skipHandler, { once: true });
    bootScreen.addEventListener('click', this._skipHandler, { once: true });

    // ── Phase 1: BIOS Screen (0.5s) ───
    bootLog.innerHTML = '';
    const biosLines = [
      'RastamanOS BIOS v2.4.1',
      'Copyright (C) 2024 Rastaman Industries',
      '',
      'CPU: RastaCore Quantum x86_64 @ 4.2GHz',
      'RAM: 16384 MB DDR5-6400',
      'GPU: RastaVision RTX 4090 Ti',
      'Storage: 2TB NVMe SSD',
      'Network: Neural Link Adapter v3.1',
      '',
    ];
    for (const line of biosLines) {
      if (this._skipped) return;
      const el = document.createElement('div');
      el.className = 'log-line log-info';
      el.style.opacity = '1';
      el.style.color = '#aaa';
      el.textContent = line;
      bootLog.appendChild(el);
    }
    progressBar.style.width = '5%';
    await this._sleep(500);
    if (this._skipped) return;

    // ── Phase 2: POST Checks ───
    bootLog.innerHTML = '';
    const postChecks = [
      { text: 'Checking RAM',          status: '16384 MB OK' },
      { text: 'Detecting storage',     status: '2TB NVMe OK' },
      { text: 'Loading kernel',        status: 'v5.2.0 OK' },
      { text: 'Initialising GPU',      status: 'Accelerated OK' },
      { text: 'Mounting filesystem',   status: 'VFS OK' },
      { text: 'Starting services',     status: 'Ready' },
    ];

    let progress = 10;
    const postStep = 30 / postChecks.length;
    for (const check of postChecks) {
      if (this._skipped) return;

      const line = document.createElement('div');
      line.className = 'log-line log-info';
      line.style.opacity = '1';
      line.innerHTML = `<span style="color:#00d4ff">[POST]</span> ${check.text}<span class="boot-dots" style="color:#555"></span>`;
      bootLog.appendChild(line);

      // Animate dots
      const dotsEl = line.querySelector('.boot-dots');
      for (let d = 0; d < 3; d++) {
        await this._sleep(120);
        if (this._skipped) return;
        dotsEl.textContent += '.';
      }

      // Show status
      line.innerHTML = `<span style="color:#00d4ff">[POST]</span> ${check.text}... <span style="color:#00ff88">${check.status}</span>`;
      gsap.fromTo(line, { x: -5 }, { x: 0, duration: 0.15 });

      progress += postStep;
      progressBar.style.width = progress + '%';
      await this._sleep(150);
    }

    if (this._skipped) return;
    await this._sleep(300);

    // ── Phase 3: OS Loading with Logo ───
    bootLog.innerHTML = '';
    const logoContainer = document.querySelector('.boot-logo');
    if (logoContainer) {
      gsap.fromTo(logoContainer, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.7)' });
    }

    const osLogs = [
      { text: 'RastamanOS v2.0 initialising...', type: 'info', delay: 200 },
      { text: 'Loading window manager... \u2713', type: 'success', delay: 250 },
      { text: 'Starting sound engine... \u2713', type: 'success', delay: 200 },
      { text: 'Loading portfolio data... \u2713', type: 'success', delay: 300 },
      { text: 'Connecting to RastaCity engine... \u2713', type: 'success', delay: 350 },
      { text: 'Initialising notification service... \u2713', type: 'success', delay: 150 },
      { text: 'Loading user accounts... \u2713', type: 'success', delay: 200 },
      { text: 'All systems operational.', type: 'success', delay: 300 },
    ];

    const osStep = 50 / osLogs.length;
    for (const log of osLogs) {
      if (this._skipped) return;
      await this._sleep(log.delay);
      if (this._skipped) return;

      const line = document.createElement('div');
      line.className = `log-line log-${log.type}`;
      line.textContent = log.text;
      bootLog.appendChild(line);
      gsap.fromTo(line, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.2 });

      progress += osStep;
      progressBar.style.width = Math.min(progress, 98) + '%';
    }

    if (this._skipped) return;

    // Fill to 100%
    progressBar.style.width = '100%';

    // Play boot sound
    try { await SoundSystem.playBoot(); } catch (e) { /* ok */ }
    await this._sleep(400);

    if (this._skipped) return;
    this._afterBoot();
  },

  // ── After Boot: Wizard or Login ──────────────────────────
  async _afterBoot() {
    // Remove skip handlers
    if (this._skipHandler) {
      document.removeEventListener('keydown', this._skipHandler);
      document.removeEventListener('touchstart', this._skipHandler);
      const bootScreen = document.getElementById('boot-screen');
      if (bootScreen) bootScreen.removeEventListener('click', this._skipHandler);
      this._skipHandler = null;
    }

    // Fade out boot screen
    const bootScreen = document.getElementById('boot-screen');
    gsap.to(bootScreen, {
      opacity: 0, duration: 0.5,
      onComplete: () => { bootScreen.style.display = 'none'; }
    });

    await this._sleep(500);

    const isFirst = await UserSystem.isFirstTime();
    if (isFirst) {
      // First-time visitor → setup wizard
      SetupWizard.show((/* onComplete */) => {
        const user = UserSystem.getCurrentUser();
        this._initDesktop(user);
      });
    } else {
      // Returning visitor → login screen
      LoginScreen.show((user) => {
        this._initDesktop(user);
      });
    }
  },

  _hideBoot() {
    const bootScreen = document.getElementById('boot-screen');
    if (bootScreen) {
      bootScreen.style.display = 'none';
      bootScreen.style.opacity = '0';
    }
  },

  // ── Desktop Init (after login) ────────────────────────────
  async _initDesktop(user) {
    // Mark visited
    localStorage.setItem('rastaman-visited', '1');

    // Apply user preferences
    if (user) {
      if (user.theme) ThemeSystem.apply(user.theme);
      // Update start menu user info
      const startUsername = document.querySelector('.start-username');
      const startAvatar = document.querySelector('.start-avatar');
      if (startUsername) startUsername.textContent = user.displayName || user.username;
      if (startAvatar) startAvatar.textContent = user.avatar || 'R';
    }

    // Init core systems
    await VFS.init();
    NotificationSystem.init();
    ThemeSystem.init();
    Kernel.init();
    Taskbar.init();
    ContextMenu.init();

    // Show desktop
    const desktop = document.getElementById('desktop');
    desktop.classList.remove('hidden');
    gsap.fromTo(desktop, { opacity: 0 }, { opacity: 1, duration: 0.5 });

    // Staggered icon fade-in
    const icons = document.querySelectorAll('.desktop-icon');
    gsap.fromTo(icons,
      { opacity: 0, y: 20, scale: 0.8 },
      { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.05, ease: 'back.out(1.4)', delay: 0.2 }
    );

    // Taskbar slide-up
    const taskbar = document.getElementById('taskbar');
    gsap.fromTo(taskbar,
      { y: 60, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out', delay: 0.4 }
    );

    // Welcome notification
    setTimeout(() => {
      const name = user ? (user.displayName || user.username) : 'Visitor';
      const isGuest = user && user.isGuest;
      const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768;
      NotificationSystem.success(
        `Welcome, ${name}!`,
        isGuest ? 'You\'re in guest mode. Data won\'t be saved.' :
        isMobile ? 'Tap icons to open apps. Try the Start Menu!' :
        'Double-click icons or use terminal. Press ? for shortcuts.'
      );
    }, 1200);

    // Show hints overlay for first-time visitors or guests
    const hintsShown = localStorage.getItem('rastaman-hints-shown');
    if (!hintsShown) {
      setTimeout(() => this._showHintsOverlay(), 2500);
    }
  },

  _showHintsOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'hints-overlay';
    overlay.innerHTML = `
      <style>
        #hints-overlay {
          position: fixed; inset: 0; z-index: 9000;
          background: rgba(0,0,0,0.65);
          display: flex; align-items: center; justify-content: center;
          opacity: 0; transition: opacity 0.4s ease;
          cursor: pointer;
          font-family: var(--font-sans, 'Inter', sans-serif);
        }
        #hints-overlay.visible { opacity: 1; }
        .hints-card {
          background: rgba(16,16,30,0.95);
          backdrop-filter: blur(24px);
          border: 1px solid rgba(0,212,255,0.2);
          border-radius: 16px;
          padding: 32px;
          max-width: 420px;
          width: 90vw;
          max-height: 80vh;
          max-height: 80dvh;
          overflow-y: auto;
          text-align: left;
          color: #fff;
          box-shadow: 0 24px 80px rgba(0,0,0,0.5);
        }
        .hints-card h2 {
          font-family: var(--font-display, 'Orbitron', sans-serif);
          font-size: 1.2rem;
          color: #00d4ff;
          margin-bottom: 16px;
          text-align: center;
        }
        .hints-list {
          list-style: none; padding: 0; margin: 0 0 20px;
        }
        .hints-list li {
          display: flex; align-items: flex-start; gap: 12px;
          padding: 10px 0;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          font-size: 0.9rem; color: #ccc; line-height: 1.4;
        }
        .hints-list li:last-child { border-bottom: none; }
        .hints-list .hint-icon {
          font-size: 1.3rem; flex-shrink: 0; width: 28px; text-align: center;
        }
        .hints-list .hint-key {
          display: inline-block; padding: 1px 6px; background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.12); border-radius: 4px;
          font-family: var(--font-mono, monospace); font-size: 0.75rem; color: #00d4ff;
        }
        .hints-dismiss {
          display: block; width: 100%; padding: 12px;
          background: linear-gradient(135deg, #00d4ff, #00ff88);
          border: none; border-radius: 8px; color: #000;
          font-weight: 600; font-size: 0.95rem; cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .hints-dismiss:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,212,255,0.3);
        }
        @media (max-width: 500px) {
          .hints-card { padding: 24px 18px; }
          .hints-card h2 { font-size: 1rem; }
          .hints-list li { font-size: 0.82rem; padding: 8px 0; }
        }
      </style>
      <div class="hints-card">
        <h2>Quick Guide</h2>
        <ul class="hints-list">
          <li><span class="hint-icon">🖱️</span><span><span class="desktop-only"><strong>Double-click</strong> desktop icons to open apps</span><span class="mobile-only"><strong>Tap</strong> desktop icons to open apps</span></span></li>
          <li><span class="hint-icon">🪟</span><span>Use <span style="color:#ffbd2e">─</span> <span style="color:#27c93f">□</span> <span style="color:#ff5f57">✕</span> buttons to minimize, maximize, and close windows</span></li>
          <li><span class="hint-icon">📌</span><span>Tap apps in the <strong>taskbar</strong> at the bottom to switch between open windows</span></li>
          <li><span class="hint-icon">☰</span><span>Tap <strong>RastaOS</strong> (bottom-left) for the start menu with all apps</span></li>
          <li><span class="hint-icon">💬</span><span>Open <strong>Hire Me</strong> to get in touch, or try the <strong>Terminal</strong> for a hacker experience</span></li>
          <li class="desktop-only"><span class="hint-icon">⌨️</span><span>Press <span class="hint-key">?</span> for keyboard shortcuts. <span class="hint-key">Ctrl+Alt+T</span> opens terminal</span></li>
          <li><span class="hint-icon">🎨</span><span>Tap the <strong>moon icon</strong> in the system tray to cycle themes</span></li>
        </ul>
        <button class="hints-dismiss" id="hints-dismiss-btn">Got it, let me explore!</button>
      </div>
    `;
    document.body.appendChild(overlay);

    requestAnimationFrame(() => overlay.classList.add('visible'));

    const dismiss = () => {
      overlay.classList.remove('visible');
      localStorage.setItem('rastaman-hints-shown', '1');
      setTimeout(() => overlay.remove(), 400);
    };

    document.getElementById('hints-dismiss-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      dismiss();
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) dismiss();
    });
  },

  // ── Shutdown ──────────────────────────────────────────────
  async shutdown() {
    // Save session notification
    NotificationSystem.info('Shutting Down', 'Saving your session...');
    await this._sleep(800);

    // Close all windows
    if (Kernel && Kernel.windows) {
      const winIds = Object.keys(Kernel.windows);
      for (const id of winIds) {
        Kernel.closeWindow(id);
        await this._sleep(100);
      }
    }
    await this._sleep(400);

    // Hide desktop
    const desktop = document.getElementById('desktop');

    // Create shutdown overlay
    const overlay = document.createElement('div');
    overlay.id = 'shutdown-overlay';
    Object.assign(overlay.style, {
      position: 'fixed', inset: '0', background: '#000',
      zIndex: '200000', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Inter', sans-serif", color: '#fff', opacity: '0'
    });
    overlay.innerHTML = `
      <div style="font-size:3rem;margin-bottom:20px">&#9211;</div>
      <div style="font-family:'Orbitron',sans-serif;font-size:1.5rem;color:#888">Goodbye</div>
    `;
    document.body.appendChild(overlay);

    gsap.to(desktop, { opacity: 0, duration: 0.5 });
    gsap.to(overlay, { opacity: 1, duration: 0.8, delay: 0.3 });

    await this._sleep(2500);

    // Final black screen with power icon
    overlay.innerHTML = `<div style="font-size:4rem;opacity:0.3">&#9211;</div>`;

    // Logout
    UserSystem.logout();
    desktop.classList.add('hidden');
  },

  // ── Restart ───────────────────────────────────────────────
  async restart() {
    await this.shutdown();
    await this._sleep(1000);

    // Remove shutdown overlay
    const overlay = document.getElementById('shutdown-overlay');
    if (overlay) overlay.remove();

    // Re-show boot screen
    const bootScreen = document.getElementById('boot-screen');
    bootScreen.style.display = 'flex';
    bootScreen.style.opacity = '1';
    const bootLog = document.getElementById('boot-log');
    if (bootLog) bootLog.innerHTML = '';
    const progressBar = document.getElementById('boot-progress-bar');
    if (progressBar) progressBar.style.width = '0%';

    // Re-init user system and run boot
    await UserSystem.init();
    this._skipped = false;
    await this._runBoot();
  },

  // ── Sleep ─────────────────────────────────────────────────
  async sleep() {
    if (this._sleepOverlay) return;

    const overlay = document.createElement('div');
    overlay.id = 'sleep-overlay';
    Object.assign(overlay.style, {
      position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.95)',
      zIndex: '200000', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Inter', sans-serif", color: '#fff', opacity: '0',
      cursor: 'pointer'
    });
    overlay.innerHTML = `
      <div id="sleep-zzz" style="font-size:4rem;opacity:0.5;margin-bottom:20px">
        <span class="zzz-1" style="position:relative;display:inline-block">z</span>
        <span class="zzz-2" style="position:relative;display:inline-block;font-size:3rem">z</span>
        <span class="zzz-3" style="position:relative;display:inline-block;font-size:2rem">z</span>
      </div>
      <div style="color:#444;font-size:0.9rem"><span class="desktop-only">Move mouse or press any key to wake</span><span class="mobile-only">Tap to wake</span></div>
    `;
    document.body.appendChild(overlay);
    this._sleepOverlay = overlay;

    gsap.to(overlay, { opacity: 1, duration: 1 });

    // Animate zzz
    const zzz1 = overlay.querySelector('.zzz-1');
    const zzz2 = overlay.querySelector('.zzz-2');
    const zzz3 = overlay.querySelector('.zzz-3');

    gsap.to(zzz1, { y: -20, opacity: 0.8, duration: 1.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to(zzz2, { y: -30, opacity: 0.6, duration: 1.8, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.3 });
    gsap.to(zzz3, { y: -40, opacity: 0.4, duration: 2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.6 });

    // Wake on mouse move or keypress
    const wake = () => {
      this._wake();
      document.removeEventListener('mousemove', wake);
      document.removeEventListener('keydown', wake);
      document.removeEventListener('click', wake);
      document.removeEventListener('touchstart', wake);
    };
    // Small delay to prevent instant wake
    setTimeout(() => {
      document.addEventListener('mousemove', wake, { once: true });
      document.addEventListener('keydown', wake, { once: true });
      document.addEventListener('click', wake, { once: true });
      document.addEventListener('touchstart', wake, { once: true });
    }, 1000);
  },

  async _wake() {
    if (!this._sleepOverlay) return;
    const overlay = this._sleepOverlay;

    // Kill all zzz tweens
    gsap.killTweensOf(overlay.querySelectorAll('.zzz-1, .zzz-2, .zzz-3'));

    // Show lock screen on wake
    const lockContent = document.createElement('div');
    Object.assign(lockContent.style, {
      position: 'absolute', inset: '0', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', opacity: '0'
    });

    const now = new Date();
    lockContent.innerHTML = `
      <div style="font-family:'Orbitron',sans-serif;font-size:5rem;font-weight:700;color:#fff;letter-spacing:4px;text-shadow:0 0 40px rgba(0,212,255,0.3)">
        ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
      </div>
      <div style="font-size:1.1rem;color:#888;margin:10px 0 40px">
        ${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      </div>
      <div style="color:#555;font-size:0.9rem"><span class="desktop-only">Click or press any key to unlock</span><span class="mobile-only">Tap to unlock</span></div>
    `;
    overlay.innerHTML = '';
    overlay.appendChild(lockContent);
    gsap.to(lockContent, { opacity: 1, duration: 0.3 });

    // Unlock handler
    const unlock = () => {
      gsap.to(overlay, {
        opacity: 0, duration: 0.4,
        onComplete: () => {
          overlay.remove();
          this._sleepOverlay = null;
        }
      });
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
      document.removeEventListener('touchstart', unlock);
    };
    setTimeout(() => {
      document.addEventListener('click', unlock, { once: true });
      document.addEventListener('keydown', unlock, { once: true });
      document.addEventListener('touchstart', unlock, { once: true });
    }, 500);
  },

  // ── Utility ───────────────────────────────────────────────
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};

// ── Service Worker Registration ─────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {});
  });
}

// ── Start on DOM ready ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Boot.start();
});
