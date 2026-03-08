// ============================================================
// RastamanOS User Account System (IndexedDB-based, offline-first)
// ============================================================
const UserSystem = {
  DB_NAME: 'RastamanOS_Users',
  DB_VERSION: 1,
  STORE_NAME: 'users',
  db: null,

  // ── Database ──────────────────────────────────────────────
  init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
          store.createIndex('username', 'username', { unique: true });
          store.createIndex('email', 'email', { unique: false });
        }
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  },

  _tx(mode = 'readonly') {
    const tx = this.db.transaction(this.STORE_NAME, mode);
    return tx.objectStore(this.STORE_NAME);
  },

  _req(idbReq) {
    return new Promise((resolve, reject) => {
      idbReq.onsuccess = () => resolve(idbReq.result);
      idbReq.onerror = () => reject(idbReq.error);
    });
  },

  // ── Crypto helpers ────────────────────────────────────────
  async _hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
  },

  _generateId() {
    return 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  },

  // ── Validation ────────────────────────────────────────────
  _validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  _passwordStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return { score, label: ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'][Math.min(score, 4)],
             color: ['#ff4444', '#ff8800', '#ffcc00', '#88cc00', '#00cc44'][Math.min(score, 4)] };
  },

  // ── CRUD ──────────────────────────────────────────────────
  async createUser(data) {
    const { username, displayName, email, password, avatar, accountType } = data;

    // Validate
    if (!username || username.length < 3) throw new Error('Username must be at least 3 characters');
    if (!password || password.length < 8) throw new Error('Password must be at least 8 characters');
    if (email && !this._validateEmail(email)) throw new Error('Invalid email format');

    // Check uniqueness
    const existing = await this.getUserByUsername(username);
    if (existing) throw new Error('Username already taken');

    const user = {
      id: this._generateId(),
      username: username.toLowerCase().trim(),
      displayName: displayName || username,
      email: email || '',
      password: await this._hashPassword(password),
      avatar: avatar || '😎',
      accountType: accountType || 'personal',
      theme: 'dark',
      wallpaper: 'default',
      accentColor: '#00d4ff',
      font: 'Inter',
      createdAt: Date.now(),
      isGuest: false
    };

    const store = this._tx('readwrite');
    await this._req(store.add(user));
    return user;
  },

  async getUserByUsername(username) {
    const store = this._tx('readonly');
    const idx = store.index('username');
    return this._req(idx.get(username.toLowerCase().trim()));
  },

  async login(username, password) {
    const user = await this.getUserByUsername(username);
    if (!user) throw new Error('User not found');

    const hash = await this._hashPassword(password);
    if (hash !== user.password) throw new Error('Incorrect password');

    // Store current user (without password hash)
    const safeUser = { ...user };
    delete safeUser.password;
    localStorage.setItem('rastaman-current-user', JSON.stringify(safeUser));
    localStorage.setItem('rastaman-visited', '1');
    return safeUser;
  },

  logout() {
    const user = this.getCurrentUser();
    if (user && user.isGuest) {
      // Delete guest accounts on logout
      this._deleteUserDirect(user.id);
    }
    localStorage.removeItem('rastaman-current-user');
  },

  getCurrentUser() {
    const data = localStorage.getItem('rastaman-current-user');
    if (!data) return null;
    try { return JSON.parse(data); } catch { return null; }
  },

  async getUsers() {
    const store = this._tx('readonly');
    return this._req(store.getAll());
  },

  async updateUser(id, data) {
    const store = this._tx('readwrite');
    const user = await this._req(store.get(id));
    if (!user) throw new Error('User not found');

    // Merge only allowed fields
    const allowed = ['displayName', 'email', 'avatar', 'theme', 'wallpaper', 'accentColor', 'font', 'accountType'];
    for (const key of allowed) {
      if (data[key] !== undefined) user[key] = data[key];
    }
    if (data.password) {
      if (data.password.length < 8) throw new Error('Password must be at least 8 characters');
      user.password = await this._hashPassword(data.password);
    }

    const storeW = this._tx('readwrite');
    await this._req(storeW.put(user));

    // Update current-user cache if it's this user
    const current = this.getCurrentUser();
    if (current && current.id === id) {
      const safeUser = { ...user };
      delete safeUser.password;
      localStorage.setItem('rastaman-current-user', JSON.stringify(safeUser));
    }
    return user;
  },

  async deleteUser(id, password) {
    const store = this._tx('readonly');
    const user = await this._req(store.get(id));
    if (!user) throw new Error('User not found');

    const hash = await this._hashPassword(password);
    if (hash !== user.password) throw new Error('Incorrect password');

    await this._deleteUserDirect(id);
  },

  async _deleteUserDirect(id) {
    const store = this._tx('readwrite');
    await this._req(store.delete(id));
    const current = this.getCurrentUser();
    if (current && current.id === id) {
      localStorage.removeItem('rastaman-current-user');
    }
  },

  async switchUser(username, password) {
    // Save current session state
    const current = this.getCurrentUser();
    if (current) {
      localStorage.setItem('rastaman-session-' + current.id, JSON.stringify({
        theme: document.documentElement.getAttribute('data-theme'),
        timestamp: Date.now()
      }));
    }
    return this.login(username, password);
  },

  async createGuestUser() {
    const guestNum = Math.floor(Math.random() * 9999);
    const guest = {
      id: 'guest_' + Date.now(),
      username: 'guest_' + guestNum,
      displayName: 'Guest',
      email: '',
      password: '',
      avatar: '👤',
      accountType: 'guest',
      theme: 'dark',
      wallpaper: 'default',
      accentColor: '#00d4ff',
      font: 'Inter',
      createdAt: Date.now(),
      isGuest: true
    };

    const store = this._tx('readwrite');
    await this._req(store.add(guest));

    const safeGuest = { ...guest };
    localStorage.setItem('rastaman-current-user', JSON.stringify(safeGuest));
    localStorage.setItem('rastaman-visited', '1');
    return safeGuest;
  },

  // ── Remember Me ───────────────────────────────────────────
  setRememberMe(username) {
    localStorage.setItem('rastaman-remember-user', username);
  },

  getRememberedUser() {
    return localStorage.getItem('rastaman-remember-user');
  },

  clearRememberMe() {
    localStorage.removeItem('rastaman-remember-user');
  },

  // ── Check first-time ─────────────────────────────────────
  async isFirstTime() {
    const users = await this.getUsers();
    return users.length === 0;
  }
};

// ============================================================
// Setup Wizard (rendered dynamically into DOM)
// ============================================================
const SetupWizard = {
  container: null,
  currentStep: 1,
  userData: {
    displayName: '',
    username: '',
    email: '',
    password: '',
    avatar: '😎',
    accountType: 'personal',
    theme: 'dark',
    wallpaper: 'default',
    accentColor: '#00d4ff'
  },

  avatars: ['😎', '🧑‍💻', '👨‍🚀', '🦊', '🐱', '🤖', '👾', '🎮', '🎧', '🌟', '🔥', '💀'],

  themes: [
    { id: 'dark',      name: 'Dark',      bg: '#0a0a1a', accent: '#00d4ff' },
    { id: 'matrix',    name: 'Matrix',    bg: '#000',    accent: '#00ff41' },
    { id: 'rasta',     name: 'Rasta',     bg: '#0a0a0a', accent: '#ff9900' },
    { id: 'light',     name: 'Light',     bg: '#e8ecf1', accent: '#0066ff' },
    { id: 'cyberpunk', name: 'Cyberpunk', bg: '#0d0015', accent: '#ff00ff' }
  ],

  show(onComplete) {
    this.onComplete = onComplete;
    this.container = document.createElement('div');
    this.container.id = 'setup-wizard';
    this.container.innerHTML = '';
    Object.assign(this.container.style, {
      position: 'fixed', inset: '0', background: '#000',
      zIndex: '100000', display: 'flex', alignItems: 'center',
      justifyContent: 'safe center', fontFamily: "'Inter', sans-serif",
      overflowY: 'auto', overflowX: 'hidden',
      WebkitOverflowScrolling: 'touch', padding: '20px 0'
    });
    document.body.appendChild(this.container);
    this._injectStyles();
    this.renderStep(1);
  },

  _injectStyles() {
    if (document.getElementById('setup-wizard-styles')) return;
    const style = document.createElement('style');
    style.id = 'setup-wizard-styles';
    style.textContent = `
      #setup-wizard { color: #fff; overflow-y: auto; -webkit-overflow-scrolling: touch; }
      .wizard-card {
        background: rgba(20,20,40,0.95); border: 1px solid rgba(0,212,255,0.2);
        border-radius: 16px; padding: 48px; max-width: 520px; width: 90vw;
        text-align: center; backdrop-filter: blur(20px);
        max-height: 90vh; max-height: 90dvh; overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .wizard-card h1 { font-family: 'Orbitron', sans-serif; font-size: 2rem;
        background: linear-gradient(135deg, #00d4ff, #00ff88); -webkit-background-clip: text;
        -webkit-text-fill-color: transparent; background-clip: text; margin-bottom: 8px; }
      .wizard-card h2 { font-size: 1.3rem; color: #00d4ff; margin-bottom: 24px; }
      .wizard-card p { color: #888; margin-bottom: 32px; line-height: 1.6; }
      .wizard-btn {
        padding: 14px 40px; border: none; border-radius: 8px; font-size: 1rem;
        font-weight: 600; cursor: pointer; transition: all 0.3s;
        background: linear-gradient(135deg, #00d4ff, #00ff88); color: #000;
      }
      .wizard-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,212,255,0.3); }
      .wizard-btn-secondary {
        background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.2);
      }
      .wizard-btn-secondary:hover { background: rgba(255,255,255,0.2); box-shadow: none; }
      .wizard-input {
        width: 100%; padding: 12px 16px; background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.15); border-radius: 8px; color: #fff;
        font-size: 0.95rem; outline: none; transition: border-color 0.3s;
        font-family: 'Inter', sans-serif;
      }
      .wizard-input:focus { border-color: #00d4ff; }
      .wizard-input::placeholder { color: #555; }
      .wizard-field { margin-bottom: 16px; text-align: left; }
      .wizard-field label { display: block; color: #888; font-size: 0.85rem; margin-bottom: 6px; }
      .wizard-strength-bar {
        height: 4px; border-radius: 2px; margin-top: 6px; transition: all 0.3s;
        background: #333;
      }
      .wizard-strength-fill { height: 100%; border-radius: 2px; transition: all 0.3s; }
      .wizard-strength-text { font-size: 0.75rem; margin-top: 4px; }
      .wizard-avatars {
        display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px;
        margin: 20px 0;
      }
      .wizard-avatar {
        font-size: 2rem; padding: 10px; background: rgba(255,255,255,0.05);
        border: 2px solid transparent; border-radius: 12px; cursor: pointer;
        transition: all 0.2s; text-align: center;
      }
      .wizard-avatar:hover { background: rgba(255,255,255,0.1); }
      .wizard-avatar.selected { border-color: #00d4ff; background: rgba(0,212,255,0.1); }
      .wizard-radio-group { display: flex; gap: 12px; margin: 12px 0 20px; flex-wrap: wrap; }
      .wizard-radio {
        flex: 1; min-width: 80px; padding: 12px; background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.15); border-radius: 8px;
        cursor: pointer; text-align: center; transition: all 0.2s; color: #ccc;
        font-size: 0.9rem;
      }
      .wizard-radio:hover { background: rgba(255,255,255,0.1); }
      .wizard-radio.selected { border-color: #00d4ff; background: rgba(0,212,255,0.1); color: #fff; }
      .wizard-themes {
        display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin: 16px 0 24px;
      }
      .wizard-theme-card {
        padding: 16px 8px; border-radius: 10px; cursor: pointer;
        border: 2px solid transparent; transition: all 0.2s; text-align: center;
      }
      .wizard-theme-card:hover { transform: translateY(-2px); }
      .wizard-theme-card.selected { border-color: #00d4ff; }
      .wizard-theme-card .theme-dot {
        width: 24px; height: 24px; border-radius: 50%; margin: 0 auto 8px;
      }
      .wizard-theme-card .theme-name { font-size: 0.75rem; color: #aaa; }
      .wizard-colors {
        display: flex; gap: 10px; justify-content: center; margin: 16px 0 24px; flex-wrap: wrap;
      }
      .wizard-color-swatch {
        width: 36px; height: 36px; border-radius: 50%; cursor: pointer;
        border: 3px solid transparent; transition: all 0.2s;
      }
      .wizard-color-swatch:hover { transform: scale(1.15); }
      .wizard-color-swatch.selected { border-color: #fff; box-shadow: 0 0 12px currentColor; }
      .wizard-steps { display: flex; justify-content: center; gap: 8px; margin-bottom: 32px; }
      .wizard-step-dot {
        width: 8px; height: 8px; border-radius: 50%; background: #333; transition: all 0.3s;
      }
      .wizard-step-dot.active { background: #00d4ff; width: 24px; border-radius: 4px; }
      .wizard-step-dot.done { background: #00ff88; }
      .wizard-error { color: #ff4444; font-size: 0.85rem; margin-top: 8px; min-height: 20px; }
      .wizard-checkmark {
        width: 80px; height: 80px; margin: 0 auto 24px;
      }
      .wizard-checkmark svg { width: 100%; height: 100%; }
      .wizard-btns { display: flex; gap: 12px; justify-content: center; margin-top: 24px; flex-wrap: wrap; }
      .wizard-pw-wrapper { position: relative; }
      .wizard-pw-toggle {
        position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
        background: none; border: none; color: #555; cursor: pointer; font-size: 1.1rem;
      }
      @media (max-width: 500px) {
        .wizard-card { padding: 24px 16px; max-height: 85vh; max-height: 85dvh; }
        .wizard-card h1 { font-size: 1.5rem; }
        .wizard-card h2 { font-size: 1.1rem; margin-bottom: 16px; }
        .wizard-card p { margin-bottom: 20px; font-size: 0.9rem; }
        .wizard-btn { padding: 12px 28px; font-size: 0.9rem; width: 100%; }
        .wizard-btns { flex-direction: column; align-items: stretch; }
        .wizard-input { padding: 10px 12px; font-size: 0.9rem; }
        .wizard-field { margin-bottom: 12px; }
        .wizard-avatars { grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .wizard-avatar { font-size: 1.6rem; padding: 8px; }
        .wizard-themes { grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .wizard-theme-card { padding: 12px 6px; }
        .wizard-radio-group { flex-direction: column; gap: 8px; }
        .wizard-radio { padding: 10px; }
        .wizard-colors { gap: 8px; }
        .wizard-color-swatch { width: 32px; height: 32px; }
        .wizard-steps { margin-bottom: 20px; }
      }
      @media (max-height: 600px) {
        .wizard-card { max-height: 95vh; max-height: 95dvh; padding: 20px 16px; }
        .wizard-card h1 { font-size: 1.3rem; }
        .wizard-card h2 { font-size: 1rem; margin-bottom: 12px; }
        .wizard-card p { margin-bottom: 16px; }
        .wizard-field { margin-bottom: 10px; }
        .wizard-avatars { margin: 10px 0; }
        .wizard-steps { margin-bottom: 16px; }
      }
    `;
    document.head.appendChild(style);
  },

  _stepDots() {
    return `<div class="wizard-steps">
      ${[1,2,3,4].map(s => `<div class="wizard-step-dot ${s === this.currentStep ? 'active' : (s < this.currentStep ? 'done' : '')}"></div>`).join('')}
    </div>`;
  },

  renderStep(step) {
    this.currentStep = step;
    const card = document.createElement('div');
    card.className = 'wizard-card';

    switch (step) {
      case 1: card.innerHTML = this._step1(); break;
      case 2: card.innerHTML = this._step2(); break;
      case 3: card.innerHTML = this._step3(); break;
      case 4: card.innerHTML = this._step4(); break;
    }

    this.container.innerHTML = '';
    this.container.appendChild(card);
    gsap.fromTo(card, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
    this._bindStep(step);
  },

  _step1() {
    return `
      ${this._stepDots()}
      <h1>RastamanOS</h1>
      <p>Welcome to your personal operating system.<br>A portfolio, a workspace, an experience.</p>
      <button class="wizard-btn" id="wiz-start">Get Started</button>
    `;
  },

  _step2() {
    return `
      ${this._stepDots()}
      <h2>Create Your Account</h2>
      <div class="wizard-field">
        <label>Display Name</label>
        <input class="wizard-input" id="wiz-name" placeholder="Your name" value="${this.userData.displayName}">
      </div>
      <div class="wizard-field">
        <label>Username</label>
        <input class="wizard-input" id="wiz-username" placeholder="username" value="${this.userData.username}" autocomplete="off">
      </div>
      <div class="wizard-field">
        <label>Email (optional)</label>
        <input class="wizard-input" id="wiz-email" type="email" placeholder="you@example.com" value="${this.userData.email}">
      </div>
      <div class="wizard-field">
        <label>Password</label>
        <div class="wizard-pw-wrapper">
          <input class="wizard-input" id="wiz-password" type="password" placeholder="Min 8 characters" value="${this.userData.password}" autocomplete="new-password">
          <button class="wizard-pw-toggle" id="wiz-pw-toggle" type="button">👁</button>
        </div>
        <div class="wizard-strength-bar"><div class="wizard-strength-fill" id="wiz-strength-fill"></div></div>
        <div class="wizard-strength-text" id="wiz-strength-text"></div>
      </div>
      <div class="wizard-field">
        <label>Choose Avatar</label>
        <div class="wizard-avatars">
          ${this.avatars.map(a => `<div class="wizard-avatar ${a === this.userData.avatar ? 'selected' : ''}" data-avatar="${a}">${a}</div>`).join('')}
        </div>
      </div>
      <div class="wizard-field">
        <label>Account Type</label>
        <div class="wizard-radio-group">
          <div class="wizard-radio ${this.userData.accountType === 'personal' ? 'selected' : ''}" data-type="personal">Personal</div>
          <div class="wizard-radio ${this.userData.accountType === 'developer' ? 'selected' : ''}" data-type="developer">Developer</div>
          <div class="wizard-radio ${this.userData.accountType === 'recruiter' ? 'selected' : ''}" data-type="recruiter">Recruiter</div>
        </div>
      </div>
      <div class="wizard-error" id="wiz-error"></div>
      <div class="wizard-btns">
        <button class="wizard-btn wizard-btn-secondary" id="wiz-back">Back</button>
        <button class="wizard-btn" id="wiz-next2">Next</button>
      </div>
    `;
  },

  _step3() {
    const accentColors = ['#00d4ff', '#00ff88', '#ff00ff', '#ff6600', '#ffcc00', '#ff4444', '#8855ff', '#00cccc'];
    return `
      ${this._stepDots()}
      <h2>Personalize Your OS</h2>
      <div class="wizard-field">
        <label>Theme</label>
        <div class="wizard-themes">
          ${this.themes.map(t => `
            <div class="wizard-theme-card ${t.id === this.userData.theme ? 'selected' : ''}" data-theme="${t.id}" style="background:${t.bg}">
              <div class="theme-dot" style="background:${t.accent}"></div>
              <div class="theme-name">${t.name}</div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="wizard-field">
        <label>Accent Color</label>
        <div class="wizard-colors">
          ${accentColors.map(c => `<div class="wizard-color-swatch ${c === this.userData.accentColor ? 'selected' : ''}" data-color="${c}" style="background:${c}"></div>`).join('')}
        </div>
      </div>
      <div class="wizard-btns">
        <button class="wizard-btn wizard-btn-secondary" id="wiz-back3">Back</button>
        <button class="wizard-btn" id="wiz-next3">Finish Setup</button>
      </div>
    `;
  },

  _step4() {
    return `
      ${this._stepDots()}
      <div class="wizard-checkmark" id="wiz-checkmark">
        <svg viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="36" stroke="#00ff88" stroke-width="3" opacity="0.3"/>
          <circle cx="40" cy="40" r="36" stroke="#00ff88" stroke-width="3"
            stroke-dasharray="226" stroke-dashoffset="226" id="wiz-check-circle"/>
          <path d="M24 40 L35 52 L56 28" stroke="#00ff88" stroke-width="3.5"
            stroke-linecap="round" stroke-linejoin="round"
            stroke-dasharray="50" stroke-dashoffset="50" id="wiz-check-tick"/>
        </svg>
      </div>
      <h1>You're All Set!</h1>
      <p>Your OS is ready, <strong>${this.userData.displayName || this.userData.username}</strong>.<br>
      Welcome to RastamanOS.</p>
      <button class="wizard-btn" id="wiz-enter">Enter Desktop</button>
    `;
  },

  _bindStep(step) {
    switch (step) {
      case 1:
        document.getElementById('wiz-start').addEventListener('click', () => this.renderStep(2));
        break;

      case 2:
        document.getElementById('wiz-back').addEventListener('click', () => this.renderStep(1));
        document.getElementById('wiz-pw-toggle').addEventListener('click', () => {
          const inp = document.getElementById('wiz-password');
          inp.type = inp.type === 'password' ? 'text' : 'password';
        });
        document.getElementById('wiz-password').addEventListener('input', (e) => {
          const s = UserSystem._passwordStrength(e.target.value);
          const fill = document.getElementById('wiz-strength-fill');
          const text = document.getElementById('wiz-strength-text');
          fill.style.width = (s.score * 25) + '%';
          fill.style.background = s.color;
          text.textContent = e.target.value ? s.label : '';
          text.style.color = s.color;
        });
        // Trigger strength for pre-filled password
        if (this.userData.password) {
          document.getElementById('wiz-password').dispatchEvent(new Event('input'));
        }
        document.querySelectorAll('.wizard-avatar').forEach(el => {
          el.addEventListener('click', () => {
            document.querySelectorAll('.wizard-avatar').forEach(a => a.classList.remove('selected'));
            el.classList.add('selected');
            this.userData.avatar = el.dataset.avatar;
          });
        });
        document.querySelectorAll('.wizard-radio').forEach(el => {
          el.addEventListener('click', () => {
            document.querySelectorAll('.wizard-radio').forEach(r => r.classList.remove('selected'));
            el.classList.add('selected');
            this.userData.accountType = el.dataset.type;
          });
        });
        document.getElementById('wiz-next2').addEventListener('click', async () => {
          const name = document.getElementById('wiz-name').value.trim();
          const username = document.getElementById('wiz-username').value.trim();
          const email = document.getElementById('wiz-email').value.trim();
          const password = document.getElementById('wiz-password').value;
          const errEl = document.getElementById('wiz-error');

          this.userData.displayName = name;
          this.userData.username = username;
          this.userData.email = email;
          this.userData.password = password;

          if (!username || username.length < 3) { errEl.textContent = 'Username must be at least 3 characters'; return; }
          if (!password || password.length < 8) { errEl.textContent = 'Password must be at least 8 characters'; return; }
          if (email && !UserSystem._validateEmail(email)) { errEl.textContent = 'Invalid email format'; return; }

          errEl.textContent = '';
          this.renderStep(3);
        });
        break;

      case 3:
        document.getElementById('wiz-back3').addEventListener('click', () => this.renderStep(2));
        document.querySelectorAll('.wizard-theme-card').forEach(el => {
          el.addEventListener('click', () => {
            document.querySelectorAll('.wizard-theme-card').forEach(c => c.classList.remove('selected'));
            el.classList.add('selected');
            this.userData.theme = el.dataset.theme;
          });
        });
        document.querySelectorAll('.wizard-color-swatch').forEach(el => {
          el.addEventListener('click', () => {
            document.querySelectorAll('.wizard-color-swatch').forEach(c => c.classList.remove('selected'));
            el.classList.add('selected');
            this.userData.accentColor = el.dataset.color;
          });
        });
        document.getElementById('wiz-next3').addEventListener('click', async () => {
          try {
            const user = await UserSystem.createUser(this.userData);
            await UserSystem.login(this.userData.username, this.userData.password);
            await UserSystem.updateUser(user.id, {
              theme: this.userData.theme,
              accentColor: this.userData.accentColor
            });
            this.renderStep(4);
          } catch (err) {
            console.error('Setup error:', err);
          }
        });
        break;

      case 4:
        // Animate checkmark
        setTimeout(() => {
          const circle = document.getElementById('wiz-check-circle');
          const tick = document.getElementById('wiz-check-tick');
          if (circle) gsap.to(circle, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' });
          if (tick) gsap.to(tick, { strokeDashoffset: 0, duration: 0.5, delay: 0.6, ease: 'power2.out' });
        }, 100);

        document.getElementById('wiz-enter').addEventListener('click', () => {
          gsap.to(this.container, {
            opacity: 0, duration: 0.5,
            onComplete: () => {
              this.container.remove();
              if (this.onComplete) this.onComplete();
            }
          });
        });
        break;
    }
  }
};

// ============================================================
// Login Screen (rendered dynamically into DOM)
// ============================================================
const LoginScreen = {
  container: null,
  selectedUser: null,
  clockInterval: null,

  async show(onLogin) {
    this.onLogin = onLogin;
    this.container = document.createElement('div');
    this.container.id = 'login-screen';
    Object.assign(this.container.style, {
      position: 'fixed', inset: '0', zIndex: '100000',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'flex-start', fontFamily: "'Inter', sans-serif",
      overflowY: 'auto', overflowX: 'hidden',
      WebkitOverflowScrolling: 'touch'
    });
    document.body.appendChild(this.container);
    this._injectStyles();
    await this._render();
    this._startClock();
  },

  _injectStyles() {
    if (document.getElementById('login-screen-styles')) return;
    const style = document.createElement('style');
    style.id = 'login-screen-styles';
    style.textContent = `
      #login-screen {
        color: #fff;
      }
      .login-bg {
        position: fixed; inset: 0; z-index: 0;
        background: linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 30%, #0a1a2e 60%, #0a0a1a 100%);
        background-size: 400% 400%;
        animation: loginBgShift 15s ease infinite;
        filter: blur(0px);
      }
      .login-bg::after {
        content: ''; position: absolute; inset: 0;
        background: rgba(0,0,0,0.4); backdrop-filter: blur(20px);
      }
      @keyframes loginBgShift {
        0%,100% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
      }
      .login-content {
        position: relative; z-index: 1; text-align: center; width: 90vw; max-width: 480px;
        padding: 40px 0; margin: auto 0;
        min-height: 100vh; min-height: 100dvh;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
      }
      .login-content-inner {
        width: 100%;
      }
      .login-clock {
        font-family: 'Orbitron', sans-serif; font-size: clamp(2.5rem, 8vw, 5rem); font-weight: 700;
        color: #fff; letter-spacing: 4px; margin-bottom: 4px;
        text-shadow: 0 0 40px rgba(0,212,255,0.3);
      }
      .login-date { font-size: clamp(0.85rem, 2.5vw, 1.1rem); color: #888; margin-bottom: 32px; }
      .login-users { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-bottom: 24px; }
      .login-user-tile {
        padding: 16px 20px; background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.1); border-radius: 16px;
        cursor: pointer; transition: all 0.3s; text-align: center; min-width: 100px;
        flex-shrink: 0;
      }
      .login-user-tile:hover { background: rgba(255,255,255,0.1); transform: translateY(-4px); }
      .login-user-tile.selected { border-color: #00d4ff; background: rgba(0,212,255,0.08); }
      .login-user-avatar { font-size: 2.2rem; margin-bottom: 6px; }
      .login-user-display { font-size: 0.9rem; color: #fff; font-weight: 500; }
      .login-user-name { font-size: 0.75rem; color: #666; margin-top: 2px; }
      .login-pw-area {
        max-height: 0; overflow: hidden; transition: max-height 0.4s ease, opacity 0.3s;
        opacity: 0;
      }
      .login-pw-area.visible { max-height: 250px; opacity: 1; }
      .login-pw-row {
        display: flex; gap: 8px; margin-bottom: 12px;
      }
      .login-pw-input {
        flex: 1; min-width: 0; padding: 12px 14px; background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.15); border-radius: 10px;
        color: #fff; font-size: 1rem; outline: none; font-family: 'Inter', sans-serif;
      }
      .login-pw-input:focus { border-color: #00d4ff; }
      .login-pw-input::placeholder { color: #555; }
      .login-pw-show {
        padding: 12px; background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.15); border-radius: 10px;
        color: #888; cursor: pointer; font-size: 1.1rem; transition: color 0.2s;
        flex-shrink: 0;
      }
      .login-pw-show:hover { color: #fff; }
      .login-signin-btn {
        width: 100%; padding: 12px; border: none; border-radius: 10px;
        background: linear-gradient(135deg, #00d4ff, #00ff88); color: #000;
        font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;
      }
      .login-signin-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,212,255,0.3); }
      .login-remember {
        display: flex; align-items: center; gap: 8px; justify-content: center;
        margin: 10px 0; color: #666; font-size: 0.85rem; cursor: pointer;
      }
      .login-remember input { accent-color: #00d4ff; cursor: pointer; }
      .login-actions { display: flex; gap: 12px; justify-content: center; margin-top: 20px; flex-wrap: wrap; }
      .login-action-btn {
        padding: 10px 20px; background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.1); border-radius: 8px;
        color: #888; cursor: pointer; font-size: 0.85rem; transition: all 0.2s;
        font-family: 'Inter', sans-serif;
      }
      .login-action-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
      .login-error {
        color: #ff4444; font-size: 0.85rem; margin-top: 8px; min-height: 20px;
      }
      .login-shake {
        animation: loginShake 0.5s ease;
      }
      @keyframes loginShake {
        0%,100% { transform: translateX(0); }
        20% { transform: translateX(-12px); }
        40% { transform: translateX(10px); }
        60% { transform: translateX(-6px); }
        80% { transform: translateX(4px); }
      }
      @media (max-width: 500px) {
        .login-content { padding: 24px 0; }
        .login-clock { letter-spacing: 2px; }
        .login-date { margin-bottom: 20px; }
        .login-users { gap: 10px; }
        .login-user-tile { min-width: 80px; padding: 12px 14px; border-radius: 12px; }
        .login-user-avatar { font-size: 1.8rem; margin-bottom: 4px; }
        .login-user-display { font-size: 0.8rem; }
        .login-pw-input { padding: 10px 12px; font-size: 0.9rem; }
        .login-pw-show { padding: 10px; }
        .login-signin-btn { padding: 10px; font-size: 0.9rem; }
        .login-actions { flex-direction: column; align-items: stretch; gap: 8px; }
        .login-action-btn { text-align: center; padding: 10px; }
      }
      @media (max-height: 600px) {
        .login-content { padding: 16px 0; min-height: auto; }
        .login-clock { font-size: 2rem !important; }
        .login-date { margin-bottom: 12px; font-size: 0.8rem; }
        .login-users { margin-bottom: 16px; }
        .login-user-tile { padding: 10px 12px; }
        .login-user-avatar { font-size: 1.5rem; }
      }
    `;
    document.head.appendChild(style);
  },

  async _render() {
    const users = await UserSystem.getUsers();
    const nonGuests = users.filter(u => !u.isGuest);
    const remembered = UserSystem.getRememberedUser();

    this.container.innerHTML = `
      <div class="login-bg"></div>
      <div class="login-content">
        <div class="login-clock" id="login-clock">00:00</div>
        <div class="login-date" id="login-date"></div>
        <div class="login-users" id="login-users">
          ${nonGuests.map(u => `
            <div class="login-user-tile" data-username="${u.username}">
              <div class="login-user-avatar">${u.avatar}</div>
              <div class="login-user-display">${u.displayName}</div>
              <div class="login-user-name">@${u.username}</div>
            </div>
          `).join('')}
        </div>
        <div class="login-pw-area" id="login-pw-area">
          <div class="login-pw-row">
            <input class="login-pw-input" id="login-pw-input" type="password" placeholder="Enter password" autocomplete="current-password">
            <button class="login-pw-show" id="login-pw-show">👁</button>
          </div>
          <label class="login-remember">
            <input type="checkbox" id="login-remember" ${remembered ? 'checked' : ''}> Remember me
          </label>
          <button class="login-signin-btn" id="login-signin">Sign In</button>
          <div class="login-error" id="login-error"></div>
        </div>
        <div class="login-actions">
          <button class="login-action-btn" id="login-add-user">+ Add User</button>
          <button class="login-action-btn" id="login-guest">Guest Session</button>
        </div>
      </div>
    `;

    this._updateClock();
    this._bindEvents();

    // Auto-select remembered user
    if (remembered) {
      const tile = this.container.querySelector(`.login-user-tile[data-username="${remembered}"]`);
      if (tile) tile.click();
    }

    // Animate in
    gsap.fromTo(this.container.querySelector('.login-content'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' });
  },

  _bindEvents() {
    // User tile selection
    this.container.querySelectorAll('.login-user-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        this.container.querySelectorAll('.login-user-tile').forEach(t => t.classList.remove('selected'));
        tile.classList.add('selected');
        this.selectedUser = tile.dataset.username;

        const pwArea = document.getElementById('login-pw-area');
        pwArea.classList.add('visible');
        setTimeout(() => document.getElementById('login-pw-input').focus(), 300);
      });
    });

    // Password show/hide
    document.getElementById('login-pw-show').addEventListener('click', () => {
      const inp = document.getElementById('login-pw-input');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    // Sign in
    const doLogin = async () => {
      if (!this.selectedUser) return;
      const password = document.getElementById('login-pw-input').value;
      const errEl = document.getElementById('login-error');
      const remember = document.getElementById('login-remember').checked;

      try {
        const user = await UserSystem.login(this.selectedUser, password);

        if (remember) UserSystem.setRememberMe(this.selectedUser);
        else UserSystem.clearRememberMe();

        this._cleanup();
        gsap.to(this.container, {
          opacity: 0, duration: 0.5,
          onComplete: () => {
            this.container.remove();
            if (this.onLogin) this.onLogin(user);
          }
        });
      } catch (err) {
        errEl.textContent = err.message;
        const pwRow = this.container.querySelector('.login-pw-row');
        pwRow.classList.add('login-shake');
        setTimeout(() => pwRow.classList.remove('login-shake'), 500);
      }
    };

    document.getElementById('login-signin').addEventListener('click', doLogin);
    document.getElementById('login-pw-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doLogin();
    });

    // Add User → show wizard
    document.getElementById('login-add-user').addEventListener('click', () => {
      this._cleanup();
      this.container.remove();
      SetupWizard.show(() => {
        if (this.onLogin) this.onLogin(UserSystem.getCurrentUser());
      });
    });

    // Guest session
    document.getElementById('login-guest').addEventListener('click', async () => {
      const guest = await UserSystem.createGuestUser();
      this._cleanup();
      gsap.to(this.container, {
        opacity: 0, duration: 0.5,
        onComplete: () => {
          this.container.remove();
          if (this.onLogin) this.onLogin(guest);
        }
      });
    });
  },

  _startClock() {
    this._updateClock();
    this.clockInterval = setInterval(() => this._updateClock(), 1000);
  },

  _updateClock() {
    const clockEl = document.getElementById('login-clock');
    const dateEl = document.getElementById('login-date');
    if (!clockEl) return;
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (dateEl) dateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  },

  _cleanup() {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }
};
