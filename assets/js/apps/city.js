/**
 * RastamanOS - City App
 * 3D city visualization of portfolio projects
 */
AppRegistry['city'] = {
  _scriptsLoaded: false,
  _listeners: [],

  init(bodyEl, winId) {
    // Build DOM structure
    bodyEl.innerHTML = `
      <div class="city-app" id="city-app-${winId}">
        <div class="city-canvas" id="city-canvas-${winId}"></div>
        <div class="city-controls">
          <button class="city-ctrl-btn" data-action="reset">Reset View</button>
          <button class="city-ctrl-btn" data-action="daynight">Day/Night</button>
          <select class="city-ctrl-btn" data-action="district">
            <option value="all">All Districts</option>
          </select>
        </div>
        <div class="city-info-panel" id="city-info-${winId}" style="display:none;">
          <button class="city-info-close">&times;</button>
          <h2 class="city-info-name"></h2>
          <span class="city-info-district"></span>
          <p class="city-info-desc"></p>
          <div class="city-info-tags"></div>
          <div class="city-info-links"></div>
        </div>
      </div>
    `;

    const canvasContainer = document.getElementById(`city-canvas-${winId}`);
    const infoPanel = document.getElementById(`city-info-${winId}`);
    const controls = bodyEl.querySelector('.city-controls');

    const loadScripts = () => {
      if (this._scriptsLoaded) {
        return Promise.resolve();
      }
      const scripts = [
        'city/buildings-data.js',
        'city/navigation.js',
        'city/city-engine.js'
      ];
      return scripts.reduce((chain, src) => {
        return chain.then(() => new Promise((resolve, reject) => {
          if (document.querySelector(`script[src="${src}"]`)) {
            resolve();
            return;
          }
          const s = document.createElement('script');
          s.src = src;
          s.onload = resolve;
          s.onerror = () => reject(new Error(`Failed to load ${src}`));
          document.head.appendChild(s);
        }));
      }, Promise.resolve()).then(() => {
        this._scriptsLoaded = true;
      });
    };

    loadScripts().then(() => {
      // Initialize engine (it handles CityNavigation internally)
      CityEngine.init(canvasContainer);

      // Populate districts dropdown from CITY_BUILDINGS data
      const districtSelect = controls.querySelector('[data-action="district"]');
      if (typeof CITY_BUILDINGS !== 'undefined') {
        const districts = new Map();
        CITY_BUILDINGS.forEach(b => {
          if (b.district && !districts.has(b.district)) {
            districts.set(b.district, b.district.replace(/_/g, ' '));
          }
        });
        districts.forEach((label, id) => {
          const opt = document.createElement('option');
          opt.value = id;
          opt.textContent = label;
          districtSelect.appendChild(opt);
        });
      }

      // Building click callback
      const onBuildingClick = (building) => {
        if (!building) return;
        infoPanel.querySelector('.city-info-name').textContent = building.name || 'Unknown';
        infoPanel.querySelector('.city-info-district').textContent = building.district || '';
        infoPanel.querySelector('.city-info-desc').textContent = building.description || '';

        const tagsEl = infoPanel.querySelector('.city-info-tags');
        tagsEl.innerHTML = '';
        if (building.tags && building.tags.length) {
          building.tags.forEach(tag => {
            const span = document.createElement('span');
            span.className = 'city-tag';
            span.textContent = tag;
            tagsEl.appendChild(span);
          });
        }

        const linksEl = infoPanel.querySelector('.city-info-links');
        linksEl.innerHTML = '';
        if (building.live) {
          const a = document.createElement('a');
          a.href = building.live;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = 'Live Demo';
          a.className = 'city-link';
          linksEl.appendChild(a);
        }
        if (building.github) {
          const a = document.createElement('a');
          a.href = building.github;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = 'GitHub';
          a.className = 'city-link';
          linksEl.appendChild(a);
        }

        infoPanel.style.display = 'flex';
      };

      CityEngine.onBuildingClick(onBuildingClick);

      // Close info panel
      const closeBtn = infoPanel.querySelector('.city-info-close');
      const onClose = () => { infoPanel.style.display = 'none'; };
      closeBtn.addEventListener('click', onClose);
      this._listeners.push({ el: closeBtn, evt: 'click', fn: onClose });

      // Control buttons
      const onControlClick = (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        if (action === 'reset') {
          CityNavigation.resetView();
        } else if (action === 'daynight') {
          CityEngine.toggleDayNight();
        }
      };
      controls.addEventListener('click', onControlClick);
      this._listeners.push({ el: controls, evt: 'click', fn: onControlClick });

      // District filter (visual highlight only - engine doesn't support full filter)
      const onDistrictChange = (e) => {
        if (e.target.dataset.action !== 'district') return;
        // No engine filter available yet - just log for now
        console.log('[CityApp] District filter:', e.target.value);
      };
      controls.addEventListener('change', onDistrictChange);
      this._listeners.push({ el: controls, evt: 'change', fn: onDistrictChange });

    }).catch(err => {
      console.error('[CityApp] Failed to initialize:', err);
      canvasContainer.innerHTML = `<p style="color:#f55;padding:1em;">Failed to load city engine.</p>`;
    });
  },

  destroy(winId) {
    // Clean up listeners
    this._listeners.forEach(({ el, evt, fn }) => {
      el.removeEventListener(evt, fn);
    });
    this._listeners = [];

    // Dispose engine
    if (typeof CityEngine !== 'undefined' && CityEngine.dispose) {
      CityEngine.dispose();
    }
  }
};
