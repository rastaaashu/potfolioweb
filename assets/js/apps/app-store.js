// App Store - Browse & Launch All RastamanOS Apps
(function () {
  const instances = {};

  // App metadata: descriptions and categories for every app
  const appMeta = {
    'terminal':            { category: 'Development',   desc: 'Full-featured terminal emulator with command history, tab completion, and custom shell commands.', featured: false },
    'portfolio':           { category: 'Portfolio',      desc: 'Interactive portfolio showcase highlighting professional experience, education, and achievements.', featured: true },
    'projects':            { category: 'Portfolio',      desc: 'Browse and explore development projects with live demos, source links, and detailed descriptions.', featured: true },
    'file-manager':        { category: 'Utilities',      desc: 'Navigate the virtual filesystem, manage files and folders with an intuitive dual-pane interface.', featured: false },
    'city':                { category: 'Entertainment',  desc: 'Explore RastaCity - an interactive 3D cityscape built right in the browser.', featured: true },
    'text-editor':         { category: 'Development',   desc: 'Code editor with syntax highlighting, multiple tabs, and support for various programming languages.', featured: false },
    'calculator':          { category: 'Utilities',      desc: 'Scientific calculator with standard and advanced mathematical operations.', featured: false },
    'settings':            { category: 'Utilities',      desc: 'Customize your RastamanOS experience - themes, display, sound, and system preferences.', featured: false },
    'browser':             { category: 'Utilities',      desc: 'Built-in web browser for navigating external sites without leaving the desktop.', featured: false },
    'music-player':        { category: 'Entertainment',  desc: 'Stream and play music with playlist management, visualizer, and playback controls.', featured: false },
    'weather':             { category: 'Utilities',      desc: 'Real-time weather forecasts with beautiful visualizations and location-based data.', featured: false },
    'paint':               { category: 'Entertainment',  desc: 'Digital canvas with brushes, shapes, colors, and layers for creative artwork.', featured: false },
    'ai-chat':             { category: 'Productivity',   desc: 'AI-powered chat assistant for questions, brainstorming, and creative writing.', featured: true },
    'calendar':            { category: 'Productivity',   desc: 'Calendar app with monthly and weekly views, event creation, and reminders.', featured: false },
    'snake':               { category: 'Entertainment',  desc: 'Classic Snake game reimagined with smooth animations and high-score tracking.', featured: false },
    'skills':              { category: 'Portfolio',      desc: 'Interactive skills visualization showcasing technical proficiencies and competencies.', featured: true },
    'system-monitor':      { category: 'Utilities',      desc: 'Monitor system performance including CPU, memory, and active process management.', featured: false },
    'ml-playground':       { category: 'Development',   desc: 'Experiment with machine learning models, datasets, and algorithms interactively.', featured: false },
    'blockchain-explorer': { category: 'Development',   desc: 'Visualize and explore blockchain data structures, transactions, and mining concepts.', featured: false },
    'image-viewer':        { category: 'Utilities',      desc: 'View and browse images with zoom, rotate, and slideshow capabilities.', featured: false },
    'task-manager':        { category: 'Utilities',      desc: 'View running processes, manage windows, and monitor resource usage.', featured: false },
  };

  const categories = ['All', 'Featured', 'Portfolio', 'Productivity', 'Development', 'Entertainment', 'Utilities'];

  function getApps() {
    const kernelApps = typeof Kernel !== 'undefined' ? Kernel.apps : {};
    const runningApps = typeof Kernel !== 'undefined' ? Kernel.getRunningApps() : [];
    const runningIds = new Set(runningApps.map(a => a.appId));

    return Object.entries(kernelApps)
      .filter(([id]) => id !== 'app-store') // exclude self
      .map(([id, app]) => {
        const meta = appMeta[id] || { category: 'Utilities', desc: 'A RastamanOS application.', featured: false };
        return {
          id,
          name: app.name,
          icon: app.icon,
          category: meta.category,
          desc: meta.desc,
          featured: meta.featured,
          running: runningIds.has(id),
          version: '1.0.0',
        };
      });
  }

  function render(bodyEl, winId, state) {
    const apps = getApps();
    const filtered = filterApps(apps, state.search, state.activeCategory);
    const featured = apps.filter(a => a.featured);

    bodyEl.innerHTML = `
      <div class="appstore" id="appstore-${winId}">
        ${buildStyles()}
        <div class="appstore-header">
          <div class="appstore-search-wrap">
            <svg class="appstore-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input type="text" class="appstore-search" placeholder="Search apps..." value="${state.search}" />
          </div>
        </div>

        <div class="appstore-body">
          <div class="appstore-categories">
            ${categories.map(c => `
              <button class="appstore-cat-btn ${state.activeCategory === c ? 'active' : ''}" data-cat="${c}">${c}</button>
            `).join('')}
          </div>

          <div class="appstore-content">
            ${state.activeCategory === 'All' || state.activeCategory === 'Featured' ? buildFeaturedSection(featured, winId) : ''}
            <div class="appstore-grid-section">
              <h2 class="appstore-section-title">${state.activeCategory === 'All' ? 'All Apps' : state.activeCategory}</h2>
              <div class="appstore-grid">
                ${filtered.length ? filtered.map(app => buildAppCard(app)).join('') : '<div class="appstore-empty">No apps found matching your search.</div>'}
              </div>
            </div>
          </div>
        </div>

        ${state.detailApp ? buildDetailModal(state.detailApp) : ''}
      </div>
    `;

    bindEvents(bodyEl, winId, state);
  }

  function filterApps(apps, search, category) {
    let result = apps;
    if (category && category !== 'All' && category !== 'Featured') {
      result = result.filter(a => a.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(a => a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || a.category.toLowerCase().includes(q));
    }
    return result;
  }

  function buildFeaturedSection(featured, winId) {
    if (!featured.length) return '';
    return `
      <div class="appstore-featured">
        <h2 class="appstore-section-title">Featured</h2>
        <div class="appstore-carousel" id="carousel-${winId}">
          <div class="appstore-carousel-track">
            ${featured.map((app, i) => `
              <div class="appstore-carousel-slide ${i === 0 ? 'active' : ''}" data-app-id="${app.id}">
                <div class="appstore-carousel-bg" style="background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary, var(--accent-primary)));">
                  <div class="appstore-carousel-content">
                    <span class="appstore-carousel-icon">${app.icon}</span>
                    <div class="appstore-carousel-info">
                      <h3>${app.name}</h3>
                      <p>${app.desc}</p>
                      <div class="appstore-carousel-meta">
                        <span class="appstore-cat-badge">${app.category}</span>
                        ${app.running ? '<span class="appstore-running-badge">Running</span>' : ''}
                      </div>
                    </div>
                    <button class="appstore-open-btn appstore-carousel-btn" data-app-id="${app.id}">Open</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="appstore-carousel-dots">
            ${featured.map((_, i) => `<button class="appstore-dot ${i === 0 ? 'active' : ''}" data-index="${i}"></button>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function buildAppCard(app) {
    return `
      <div class="appstore-card" data-app-id="${app.id}">
        <div class="appstore-card-icon">${app.icon}</div>
        <div class="appstore-card-info">
          <div class="appstore-card-name">${app.name}</div>
          <div class="appstore-card-desc">${app.desc}</div>
          <div class="appstore-card-footer">
            <span class="appstore-cat-badge small">${app.category}</span>
            ${app.running ? '<span class="appstore-running-dot" title="Running"></span>' : ''}
          </div>
        </div>
        <button class="appstore-open-btn small" data-app-id="${app.id}">${app.running ? 'Focus' : 'Open'}</button>
      </div>
    `;
  }

  function buildDetailModal(app) {
    return `
      <div class="appstore-modal-overlay" data-close-modal>
        <div class="appstore-modal">
          <button class="appstore-modal-close" data-close-modal>&times;</button>
          <div class="appstore-modal-header">
            <span class="appstore-modal-icon">${app.icon}</span>
            <div>
              <h2 class="appstore-modal-name">${app.name}</h2>
              <span class="appstore-cat-badge">${app.category}</span>
              ${app.running ? '<span class="appstore-running-badge">Running</span>' : ''}
            </div>
          </div>
          <div class="appstore-modal-body">
            <div class="appstore-modal-section">
              <h3>About</h3>
              <p>${app.desc}</p>
            </div>
            <div class="appstore-modal-section">
              <h3>Information</h3>
              <div class="appstore-modal-info-grid">
                <div class="appstore-modal-info-item">
                  <span class="info-label">Version</span>
                  <span class="info-value">${app.version}</span>
                </div>
                <div class="appstore-modal-info-item">
                  <span class="info-label">Category</span>
                  <span class="info-value">${app.category}</span>
                </div>
                <div class="appstore-modal-info-item">
                  <span class="info-label">Status</span>
                  <span class="info-value">${app.running ? 'Running' : 'Not Running'}</span>
                </div>
                <div class="appstore-modal-info-item">
                  <span class="info-label">Developer</span>
                  <span class="info-value">RastamanOS</span>
                </div>
              </div>
            </div>
            <div class="appstore-modal-section appstore-modal-preview">
              <h3>Preview</h3>
              <div class="appstore-preview-placeholder">
                <span class="appstore-preview-icon">${app.icon}</span>
                <p>Launch <strong>${app.name}</strong> to explore its full features</p>
              </div>
            </div>
          </div>
          <div class="appstore-modal-footer">
            <button class="appstore-open-btn large" data-app-id="${app.id}">${app.running ? 'Focus' : 'Open App'}</button>
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents(bodyEl, winId, state) {
    const container = bodyEl.querySelector(`#appstore-${winId}`);
    if (!container) return;

    // Search
    const searchInput = container.querySelector('.appstore-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        state.search = e.target.value;
        render(bodyEl, winId, state);
        const newInput = bodyEl.querySelector('.appstore-search');
        if (newInput) { newInput.focus(); newInput.selectionStart = newInput.selectionEnd = newInput.value.length; }
      }, 200);
    });

    // Category buttons
    container.querySelectorAll('.appstore-cat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.dataset.cat;
        state.search = '';
        render(bodyEl, winId, state);
      });
    });

    // Open buttons
    container.querySelectorAll('.appstore-open-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const appId = btn.dataset.appId;
        if (appId && typeof Kernel !== 'undefined') {
          Kernel.openApp(appId);
        }
      });
    });

    // App card clicks -> detail modal
    container.querySelectorAll('.appstore-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.appstore-open-btn')) return;
        const appId = card.dataset.appId;
        const apps = getApps();
        state.detailApp = apps.find(a => a.id === appId) || null;
        render(bodyEl, winId, state);
      });
    });

    // Featured carousel slide clicks
    container.querySelectorAll('.appstore-carousel-slide').forEach(slide => {
      slide.addEventListener('click', (e) => {
        if (e.target.closest('.appstore-open-btn')) return;
        const appId = slide.dataset.appId;
        const apps = getApps();
        state.detailApp = apps.find(a => a.id === appId) || null;
        render(bodyEl, winId, state);
      });
    });

    // Close modal
    container.querySelectorAll('[data-close-modal]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target === el || e.target.classList.contains('appstore-modal-close')) {
          state.detailApp = null;
          render(bodyEl, winId, state);
        }
      });
    });

    // Carousel dots
    container.querySelectorAll('.appstore-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const index = parseInt(dot.dataset.index);
        const slides = container.querySelectorAll('.appstore-carousel-slide');
        const dots = container.querySelectorAll('.appstore-dot');
        slides.forEach((s, i) => s.classList.toggle('active', i === index));
        dots.forEach((d, i) => d.classList.toggle('active', i === index));
        state.carouselIndex = index;
      });
    });

    // Auto-rotate carousel
    if (state.carouselTimer) clearInterval(state.carouselTimer);
    const slides = container.querySelectorAll('.appstore-carousel-slide');
    if (slides.length > 1) {
      state.carouselTimer = setInterval(() => {
        state.carouselIndex = ((state.carouselIndex || 0) + 1) % slides.length;
        const allSlides = container.querySelectorAll('.appstore-carousel-slide');
        const allDots = container.querySelectorAll('.appstore-dot');
        if (allSlides.length) {
          allSlides.forEach((s, i) => s.classList.toggle('active', i === state.carouselIndex));
          allDots.forEach((d, i) => d.classList.toggle('active', i === state.carouselIndex));
        }
      }, 5000);
    }
  }

  function buildStyles() {
    return `<style>
      .appstore {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--bg-primary, #1e1e2e);
        color: var(--text-primary, #cdd6f4);
        font-family: var(--font-sans, 'Inter', sans-serif);
        overflow: hidden;
        position: relative;
      }

      /* Header */
      .appstore-header {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
        flex-shrink: 0;
      }
      .appstore-search-wrap {
        position: relative;
        max-width: 400px;
      }
      .appstore-search-icon {
        position: absolute;
        left: 10px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--text-secondary, rgba(255,255,255,0.4));
        pointer-events: none;
      }
      .appstore-search {
        width: 100%;
        padding: 8px 12px 8px 34px;
        background: var(--bg-secondary, rgba(255,255,255,0.06));
        border: 1px solid var(--border, rgba(255,255,255,0.1));
        border-radius: var(--radius-md, 8px);
        color: var(--text-primary, #cdd6f4);
        font-size: 13px;
        font-family: var(--font-sans, 'Inter', sans-serif);
        outline: none;
        transition: border-color 0.2s;
        box-sizing: border-box;
      }
      .appstore-search:focus {
        border-color: var(--accent-primary, #89b4fa);
      }

      /* Body layout */
      .appstore-body {
        display: flex;
        flex: 1;
        overflow: hidden;
      }

      /* Sidebar categories */
      .appstore-categories {
        width: 150px;
        flex-shrink: 0;
        padding: 12px 8px;
        border-right: 1px solid var(--border, rgba(255,255,255,0.08));
        display: flex;
        flex-direction: column;
        gap: 2px;
        overflow-y: auto;
      }
      .appstore-cat-btn {
        display: block;
        width: 100%;
        padding: 8px 12px;
        background: none;
        border: none;
        border-radius: var(--radius-md, 6px);
        color: var(--text-secondary, rgba(255,255,255,0.6));
        font-size: 13px;
        font-family: var(--font-sans, 'Inter', sans-serif);
        text-align: left;
        cursor: pointer;
        transition: all 0.15s;
      }
      .appstore-cat-btn:hover {
        background: var(--bg-secondary, rgba(255,255,255,0.06));
        color: var(--text-primary, #cdd6f4);
      }
      .appstore-cat-btn.active {
        background: var(--accent-primary, #89b4fa);
        color: #fff;
        font-weight: 600;
      }

      /* Main content */
      .appstore-content {
        flex: 1;
        overflow-y: auto;
        padding: 16px 20px;
      }

      /* Section title */
      .appstore-section-title {
        font-size: 18px;
        font-weight: 700;
        margin: 0 0 12px 0;
        color: var(--text-primary, #cdd6f4);
      }

      /* Featured carousel */
      .appstore-featured {
        margin-bottom: 24px;
      }
      .appstore-carousel {
        position: relative;
      }
      .appstore-carousel-track {
        position: relative;
        border-radius: var(--radius-lg, 12px);
        overflow: hidden;
        min-height: 160px;
      }
      .appstore-carousel-slide {
        display: none;
        cursor: pointer;
      }
      .appstore-carousel-slide.active {
        display: block;
        animation: appstoreFadeIn 0.4s ease;
      }
      @keyframes appstoreFadeIn {
        from { opacity: 0; transform: scale(0.98); }
        to { opacity: 1; transform: scale(1); }
      }
      .appstore-carousel-bg {
        padding: 28px 32px;
        border-radius: var(--radius-lg, 12px);
        min-height: 130px;
        display: flex;
        align-items: center;
      }
      .appstore-carousel-content {
        display: flex;
        align-items: center;
        gap: 20px;
        width: 100%;
      }
      .appstore-carousel-icon {
        font-size: 52px;
        flex-shrink: 0;
        filter: drop-shadow(0 2px 8px rgba(0,0,0,0.3));
      }
      .appstore-carousel-info {
        flex: 1;
        min-width: 0;
      }
      .appstore-carousel-info h3 {
        margin: 0 0 6px 0;
        font-size: 22px;
        font-weight: 700;
        color: #fff;
        text-shadow: 0 1px 3px rgba(0,0,0,0.3);
      }
      .appstore-carousel-info p {
        margin: 0 0 10px 0;
        font-size: 13px;
        color: rgba(255,255,255,0.85);
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .appstore-carousel-meta {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .appstore-carousel-btn {
        flex-shrink: 0;
      }
      .appstore-carousel-dots {
        display: flex;
        justify-content: center;
        gap: 6px;
        margin-top: 10px;
      }
      .appstore-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        border: none;
        background: var(--text-secondary, rgba(255,255,255,0.25));
        cursor: pointer;
        padding: 0;
        transition: all 0.2s;
      }
      .appstore-dot.active {
        background: var(--accent-primary, #89b4fa);
        width: 20px;
        border-radius: 4px;
      }

      /* App grid */
      .appstore-grid-section {
        margin-bottom: 16px;
      }
      .appstore-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 10px;
      }
      .appstore-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        background: var(--bg-secondary, rgba(255,255,255,0.04));
        border: 1px solid var(--border, rgba(255,255,255,0.06));
        border-radius: var(--radius-md, 8px);
        cursor: pointer;
        transition: all 0.2s;
      }
      .appstore-card:hover {
        background: rgba(255,255,255,0.08);
        border-color: var(--accent-primary, #89b4fa);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      }
      .appstore-card-icon {
        font-size: 36px;
        flex-shrink: 0;
        width: 48px;
        height: 48px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255,255,255,0.05);
        border-radius: var(--radius-md, 8px);
      }
      .appstore-card-info {
        flex: 1;
        min-width: 0;
      }
      .appstore-card-name {
        font-size: 14px;
        font-weight: 600;
        color: var(--text-primary, #cdd6f4);
        margin-bottom: 3px;
      }
      .appstore-card-desc {
        font-size: 11px;
        color: var(--text-secondary, rgba(255,255,255,0.5));
        line-height: 1.35;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        margin-bottom: 5px;
      }
      .appstore-card-footer {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      /* Badges */
      .appstore-cat-badge {
        display: inline-block;
        padding: 2px 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 10px;
        font-size: 11px;
        color: rgba(255,255,255,0.7);
        font-weight: 500;
      }
      .appstore-cat-badge.small {
        font-size: 10px;
        padding: 1px 6px;
      }
      .appstore-running-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        background: rgba(46, 204, 113, 0.2);
        border-radius: 10px;
        font-size: 11px;
        color: #2ecc71;
        font-weight: 500;
      }
      .appstore-running-badge::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #2ecc71;
        animation: appstorePulse 2s infinite;
      }
      .appstore-running-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #2ecc71;
        display: inline-block;
        animation: appstorePulse 2s infinite;
      }
      @keyframes appstorePulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }

      /* Open button */
      .appstore-open-btn {
        padding: 6px 16px;
        background: var(--accent-primary, #89b4fa);
        border: none;
        border-radius: var(--radius-md, 6px);
        color: #fff;
        font-size: 12px;
        font-weight: 600;
        font-family: var(--font-sans, 'Inter', sans-serif);
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .appstore-open-btn:hover {
        filter: brightness(1.15);
        transform: scale(1.03);
      }
      .appstore-open-btn.small {
        padding: 4px 12px;
        font-size: 11px;
      }
      .appstore-open-btn.large {
        padding: 10px 32px;
        font-size: 14px;
        border-radius: var(--radius-md, 8px);
      }

      /* Empty state */
      .appstore-empty {
        grid-column: 1 / -1;
        text-align: center;
        padding: 40px 20px;
        color: var(--text-secondary, rgba(255,255,255,0.4));
        font-size: 14px;
      }

      /* Detail modal */
      .appstore-modal-overlay {
        position: absolute;
        inset: 0;
        background: rgba(0,0,0,0.6);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
        animation: appstoreFadeIn 0.2s ease;
      }
      .appstore-modal {
        background: var(--bg-primary, #1e1e2e);
        border: 1px solid var(--border, rgba(255,255,255,0.1));
        border-radius: var(--radius-lg, 12px);
        width: 90%;
        max-width: 520px;
        max-height: 85%;
        overflow-y: auto;
        box-shadow: 0 16px 48px rgba(0,0,0,0.4);
        position: relative;
      }
      .appstore-modal-close {
        position: absolute;
        top: 12px;
        right: 14px;
        background: none;
        border: none;
        color: var(--text-secondary, rgba(255,255,255,0.5));
        font-size: 22px;
        cursor: pointer;
        padding: 0;
        line-height: 1;
        z-index: 1;
        transition: color 0.15s;
      }
      .appstore-modal-close:hover {
        color: var(--text-primary, #cdd6f4);
      }
      .appstore-modal-header {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 24px 24px 16px;
        border-bottom: 1px solid var(--border, rgba(255,255,255,0.06));
      }
      .appstore-modal-icon {
        font-size: 48px;
        width: 64px;
        height: 64px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255,255,255,0.05);
        border-radius: var(--radius-lg, 12px);
        flex-shrink: 0;
      }
      .appstore-modal-name {
        margin: 0 0 6px 0;
        font-size: 22px;
        font-weight: 700;
        color: var(--text-primary, #cdd6f4);
      }
      .appstore-modal-body {
        padding: 20px 24px;
      }
      .appstore-modal-section {
        margin-bottom: 20px;
      }
      .appstore-modal-section:last-child {
        margin-bottom: 0;
      }
      .appstore-modal-section h3 {
        margin: 0 0 8px 0;
        font-size: 13px;
        font-weight: 600;
        color: var(--text-secondary, rgba(255,255,255,0.5));
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .appstore-modal-section p {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: var(--text-primary, #cdd6f4);
      }
      .appstore-modal-info-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .appstore-modal-info-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .appstore-modal-info-item .info-label {
        font-size: 11px;
        color: var(--text-secondary, rgba(255,255,255,0.4));
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
      .appstore-modal-info-item .info-value {
        font-size: 14px;
        font-weight: 500;
        color: var(--text-primary, #cdd6f4);
      }
      .appstore-preview-placeholder {
        background: var(--bg-secondary, rgba(255,255,255,0.04));
        border: 1px dashed var(--border, rgba(255,255,255,0.1));
        border-radius: var(--radius-md, 8px);
        padding: 32px 20px;
        text-align: center;
        color: var(--text-secondary, rgba(255,255,255,0.4));
      }
      .appstore-preview-icon {
        font-size: 40px;
        display: block;
        margin-bottom: 10px;
      }
      .appstore-preview-placeholder p {
        font-size: 13px;
        color: var(--text-secondary, rgba(255,255,255,0.4));
      }
      .appstore-modal-footer {
        padding: 16px 24px 20px;
        text-align: center;
        border-top: 1px solid var(--border, rgba(255,255,255,0.06));
      }

      /* Scrollbar */
      .appstore-content::-webkit-scrollbar,
      .appstore-modal::-webkit-scrollbar {
        width: 6px;
      }
      .appstore-content::-webkit-scrollbar-track,
      .appstore-modal::-webkit-scrollbar-track {
        background: transparent;
      }
      .appstore-content::-webkit-scrollbar-thumb,
      .appstore-modal::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,0.1);
        border-radius: 3px;
      }
      .appstore-content::-webkit-scrollbar-thumb:hover,
      .appstore-modal::-webkit-scrollbar-thumb:hover {
        background: rgba(255,255,255,0.2);
      }
    </style>`;
  }

  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['app-store'] = {
    init(bodyEl, winId) {
      const state = {
        search: '',
        activeCategory: 'All',
        detailApp: null,
        carouselIndex: 0,
        carouselTimer: null,
      };
      instances[winId] = state;
      render(bodyEl, winId, state);
    },
    destroy(winId) {
      if (instances[winId]) {
        if (instances[winId].carouselTimer) {
          clearInterval(instances[winId].carouselTimer);
        }
        delete instances[winId];
      }
    }
  };
})();
