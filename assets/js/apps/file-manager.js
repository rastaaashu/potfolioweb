// File Manager App - VFS Explorer
(function () {
  window.AppRegistry = window.AppRegistry || {};

  window.AppRegistry['file-manager'] = {
    _instances: {},

    init(bodyEl, winId) {
      const instance = {
        currentPath: '/home/rastaman',
        history: ['/home/rastaman'],
        historyIdx: 0
      };
      this._instances[winId] = instance;

      bodyEl.innerHTML = `
        <div class="file-manager-app">
          <div class="fm-toolbar">
            <button class="fm-nav-btn" id="fm-back-${winId}" title="Back" disabled>&larr;</button>
            <button class="fm-nav-btn" id="fm-fwd-${winId}" title="Forward" disabled>&rarr;</button>
            <button class="fm-nav-btn" id="fm-up-${winId}" title="Up">&uarr;</button>
            <div class="fm-path" id="fm-path-${winId}">/home/rastaman</div>
          </div>
          <div class="fm-body" id="fm-body-${winId}"></div>
        </div>
      `;

      const style = document.createElement('style');
      style.id = `fm-style-${winId}`;
      style.textContent = `
        .file-manager-app {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--window-bg, #1e1e2e);
          color: var(--text-primary, #cdd6f4);
          font-family: 'Inter', 'Segoe UI', sans-serif;
        }
        .fm-toolbar {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          background: rgba(0,0,0,0.15);
          flex-shrink: 0;
        }
        .fm-nav-btn {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          color: var(--text-primary, #cdd6f4);
          width: 32px;
          height: 32px;
          font-size: 16px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s;
        }
        .fm-nav-btn:hover:not(:disabled) { background: rgba(255,255,255,0.12); }
        .fm-nav-btn:disabled { opacity: 0.3; cursor: default; }
        .fm-path {
          flex: 1;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          padding: 6px 12px;
          font-size: 13px;
          font-family: 'SF Mono', 'Fira Code', monospace;
          color: rgba(255,255,255,0.7);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .fm-body {
          flex: 1;
          overflow-y: auto;
          padding: 8px;
        }
        .fm-item {
          display: grid;
          grid-template-columns: 32px 1fr 80px 140px;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s;
          font-size: 13px;
        }
        .fm-item:hover { background: rgba(255,255,255,0.06); }
        .fm-item:active { background: rgba(255,255,255,0.1); }
        .fm-item-icon {
          font-size: 22px;
          text-align: center;
        }
        .fm-item-name {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-weight: 500;
        }
        .fm-item-size {
          text-align: right;
          color: rgba(255,255,255,0.4);
          font-size: 12px;
          font-family: 'SF Mono', 'Fira Code', monospace;
        }
        .fm-item-date {
          text-align: right;
          color: rgba(255,255,255,0.4);
          font-size: 12px;
        }
        .fm-empty {
          text-align: center;
          color: rgba(255,255,255,0.3);
          padding: 40px 20px;
          font-size: 14px;
        }
        .fm-header {
          display: grid;
          grid-template-columns: 32px 1fr 80px 140px;
          gap: 8px;
          padding: 4px 12px 8px;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: rgba(255,255,255,0.35);
          border-bottom: 1px solid rgba(255,255,255,0.05);
          margin-bottom: 4px;
        }
      `;
      document.head.appendChild(style);

      const backBtn = document.getElementById(`fm-back-${winId}`);
      const fwdBtn = document.getElementById(`fm-fwd-${winId}`);
      const upBtn = document.getElementById(`fm-up-${winId}`);
      const pathEl = document.getElementById(`fm-path-${winId}`);

      backBtn.addEventListener('click', () => {
        if (instance.historyIdx > 0) {
          instance.historyIdx--;
          instance.currentPath = instance.history[instance.historyIdx];
          renderDir();
        }
      });

      fwdBtn.addEventListener('click', () => {
        if (instance.historyIdx < instance.history.length - 1) {
          instance.historyIdx++;
          instance.currentPath = instance.history[instance.historyIdx];
          renderDir();
        }
      });

      upBtn.addEventListener('click', () => {
        const parent = instance.currentPath.replace(/\/?$/, '').split('/').slice(0, -1).join('/') || '/';
        navigateTo(parent);
      });

      function navigateTo(path) {
        // Trim history after current index
        instance.history = instance.history.slice(0, instance.historyIdx + 1);
        instance.history.push(path);
        instance.historyIdx = instance.history.length - 1;
        instance.currentPath = path;
        renderDir();
      }

      function updateNavButtons() {
        backBtn.disabled = instance.historyIdx <= 0;
        fwdBtn.disabled = instance.historyIdx >= instance.history.length - 1;
        // Disable up if at root
        upBtn.disabled = instance.currentPath === '' || instance.currentPath === '/';
      }

      function getFileIcon(item) {
        if (item.type === 'dir') return '\uD83D\uDCC1'; // folder
        const name = item.path.toLowerCase();
        if (name.endsWith('.md')) return '\uD83D\uDCC4';
        if (name.endsWith('.txt')) return '\uD83D\uDCC4';
        if (name.endsWith('.pdf')) return '\uD83D\uDCC5';
        if (name.endsWith('.js') || name.endsWith('.py') || name.endsWith('.html') || name.endsWith('.css')) return '\uD83D\uDCBB';
        if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.gif') || name.endsWith('.svg')) return '\uD83D\uDDBC\uFE0F';
        if (name.endsWith('.mp3') || name.endsWith('.wav') || name.endsWith('.ogg')) return '\uD83C\uDFB5';
        return '\uD83D\uDCC4';
      }

      function formatSize(item) {
        if (item.type === 'dir') return '--';
        if (!item.content) return '0 B';
        const bytes = new Blob([item.content]).size;
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
      }

      function formatDate(ts) {
        if (!ts) return '--';
        const d = new Date(ts);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }

      async function renderDir() {
        const fmBody = document.getElementById(`fm-body-${winId}`);
        if (!fmBody) return;
        pathEl.textContent = instance.currentPath || '/';
        updateNavButtons();

        try {
          const items = await VFS.listDir(instance.currentPath);

          if (!items || items.length === 0) {
            fmBody.innerHTML = '<div class="fm-empty">This folder is empty</div>';
            return;
          }

          // Sort: dirs first, then alphabetically
          items.sort((a, b) => {
            if (a.type === 'dir' && b.type !== 'dir') return -1;
            if (a.type !== 'dir' && b.type === 'dir') return 1;
            const nameA = VFS.getFileName(a.path).toLowerCase();
            const nameB = VFS.getFileName(b.path).toLowerCase();
            return nameA.localeCompare(nameB);
          });

          // Filter hidden files
          const visible = items.filter(item => {
            const name = VFS.getFileName(item.path);
            return !name.startsWith('.');
          });

          if (visible.length === 0) {
            fmBody.innerHTML = '<div class="fm-empty">This folder is empty</div>';
            return;
          }

          let html = `<div class="fm-header">
            <span></span><span>Name</span><span style="text-align:right">Size</span><span style="text-align:right">Modified</span>
          </div>`;

          visible.forEach(item => {
            const name = VFS.getFileName(item.path);
            const icon = getFileIcon(item);
            const size = formatSize(item);
            const date = formatDate(item.modified);
            html += `<div class="fm-item" data-path="${item.path}" data-type="${item.type}">
              <span class="fm-item-icon">${icon}</span>
              <span class="fm-item-name" title="${name}">${name}</span>
              <span class="fm-item-size">${size}</span>
              <span class="fm-item-date">${date}</span>
            </div>`;
          });

          fmBody.innerHTML = html;

          // Attach double-click handlers
          fmBody.querySelectorAll('.fm-item').forEach(el => {
            el.addEventListener('dblclick', () => {
              const path = el.dataset.path;
              const type = el.dataset.type;
              if (type === 'dir') {
                navigateTo(path.replace(/\/$/, ''));
              } else {
                openFile(path);
              }
            });
          });
        } catch (err) {
          const fmBody2 = document.getElementById(`fm-body-${winId}`);
          if (fmBody2) fmBody2.innerHTML = '<div class="fm-empty">Error loading directory</div>';
        }
      }

      function openFile(path) {
        const ext = path.split('.').pop().toLowerCase();
        // Open in text editor for text-based files
        if (['txt', 'md', 'js', 'py', 'html', 'css', 'json', 'xml', 'yml', 'yaml', 'sh', 'log', 'csv'].includes(ext)) {
          if (Kernel.apps['text-editor']) {
            Kernel.openApp('text-editor').then(newWinId => {
              // Give the app time to initialize, then load the file
              setTimeout(async () => {
                const editorBody = document.getElementById(`body-${newWinId}`);
                if (editorBody && window.AppRegistry['text-editor'] && window.AppRegistry['text-editor'].openFile) {
                  window.AppRegistry['text-editor'].openFile(newWinId, path);
                }
              }, 300);
            });
          }
        } else {
          // Try to open with text editor as fallback
          if (Kernel.apps['text-editor']) {
            Kernel.openApp('text-editor').then(newWinId => {
              setTimeout(async () => {
                const editorBody = document.getElementById(`body-${newWinId}`);
                if (editorBody && window.AppRegistry['text-editor'] && window.AppRegistry['text-editor'].openFile) {
                  window.AppRegistry['text-editor'].openFile(newWinId, path);
                }
              }, 300);
            });
          }
        }
      }

      // Initial render
      renderDir();
    },

    destroy(winId) {
      delete this._instances[winId];
      const style = document.getElementById(`fm-style-${winId}`);
      if (style) style.remove();
    }
  };
})();
