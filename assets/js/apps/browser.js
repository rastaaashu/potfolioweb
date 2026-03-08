// Browser App - Mini browser with iframe navigation
(function () {
  window.AppRegistry = window.AppRegistry || {};

  const BOOKMARKS = [
    { label: 'GitHub', url: 'https://github.com' },
    { label: 'Telegram', url: 'https://t.me/rastaashu' }
  ];

  window.AppRegistry['browser'] = {
    instances: {},

    init(bodyEl, winId) {
      bodyEl.innerHTML = `
        <div class="browser-app">
          <div class="browser-toolbar">
            <button class="browser-nav-btn" data-action="back" title="Back">&#9664;</button>
            <button class="browser-nav-btn" data-action="forward" title="Forward">&#9654;</button>
            <button class="browser-nav-btn" data-action="refresh" title="Refresh">&#8635;</button>
            <input class="browser-url" type="url" inputmode="url" placeholder="Enter URL..." value="about:blank" />
          </div>
          <div class="browser-bookmarks">
            ${BOOKMARKS.map(b => `<button class="browser-bookmark-btn" data-url="${b.url}">${b.label}</button>`).join('')}
          </div>
          <div class="browser-viewport">
            <iframe class="browser-frame" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" src="about:blank"></iframe>
            <div class="browser-blocked" style="display:none;">
              <div class="browser-blocked-content">
                <span class="browser-blocked-icon">&#128683;</span>
                <p>This site blocks embedding</p>
                <button class="browser-open-external">Open in New Tab</button>
              </div>
            </div>
          </div>
        </div>
      `;

      const app = bodyEl.querySelector('.browser-app');
      const urlInput = app.querySelector('.browser-url');
      const frame = app.querySelector('.browser-frame');
      const blocked = app.querySelector('.browser-blocked');
      const openExternal = app.querySelector('.browser-open-external');
      const history = { stack: ['about:blank'], index: 0 };
      let currentUrl = 'about:blank';

      const navigate = (url) => {
        if (!url) return;
        if (!/^https?:\/\//i.test(url) && url !== 'about:blank') {
          url = 'https://' + url;
        }
        currentUrl = url;
        urlInput.value = url;
        blocked.style.display = 'none';
        frame.style.display = '';

        try {
          frame.src = url;
        } catch (e) {
          showBlocked(url);
        }

        // Push to history
        if (history.stack[history.index] !== url) {
          history.stack = history.stack.slice(0, history.index + 1);
          history.stack.push(url);
          history.index = history.stack.length - 1;
        }
      };

      const showBlocked = (url) => {
        frame.style.display = 'none';
        blocked.style.display = 'flex';
        openExternal.onclick = () => window.open(url, '_blank');
      };

      // Detect iframe load errors
      frame.addEventListener('load', () => {
        try {
          // Try accessing contentDocument - blocked by CORS if cross-origin
          const doc = frame.contentDocument || frame.contentWindow.document;
          // If empty or error page
          if (doc && doc.body && doc.body.innerHTML === '') {
            // Might be blocked
          }
        } catch (e) {
          // Cross-origin is fine, means it loaded
        }
      });

      frame.addEventListener('error', () => {
        showBlocked(currentUrl);
      });

      // Navigation buttons
      app.querySelectorAll('.browser-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const action = btn.dataset.action;
          if (action === 'back' && history.index > 0) {
            history.index--;
            const url = history.stack[history.index];
            currentUrl = url;
            urlInput.value = url;
            blocked.style.display = 'none';
            frame.style.display = '';
            frame.src = url;
          } else if (action === 'forward' && history.index < history.stack.length - 1) {
            history.index++;
            const url = history.stack[history.index];
            currentUrl = url;
            urlInput.value = url;
            blocked.style.display = 'none';
            frame.style.display = '';
            frame.src = url;
          } else if (action === 'refresh') {
            if (currentUrl && currentUrl !== 'about:blank') {
              blocked.style.display = 'none';
              frame.style.display = '';
              frame.src = currentUrl;
            }
          }
        });
      });

      // URL bar enter
      urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          navigate(urlInput.value.trim());
        }
      });

      // Bookmark buttons
      app.querySelectorAll('.browser-bookmark-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          navigate(btn.dataset.url);
        });
      });

      this.instances[winId] = { frame };
    },

    destroy(winId) {
      const inst = this.instances[winId];
      if (inst) {
        if (inst.frame) inst.frame.src = 'about:blank';
        delete this.instances[winId];
      }
    }
  };
})();
