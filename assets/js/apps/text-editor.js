// Text Editor App - Simple code editor with tabs
(function () {
  window.AppRegistry = window.AppRegistry || {};

  const DEFAULT_FILES = {
    'hello.js': `// Hello World in JavaScript
function greet(name) {
  console.log(\`Hello, \${name}! Welcome to RastamanOS.\`);
}

const skills = ['Web Dev', 'Web3', 'ML/AI', 'Data Science'];
skills.forEach(skill => {
  console.log(\`Proficient in: \${skill}\`);
});

greet('Visitor');`,

    'styles.css': `/* RastamanOS Custom Styles */
:root {
  --primary: #00d4ff;
  --secondary: #ff4444;
  --bg-dark: #0a0a0a;
  --text: #e0e0e0;
}

.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
  background: var(--bg-dark);
  color: var(--text);
  border-radius: 8px;
}

.highlight {
  color: var(--primary);
  font-weight: bold;
}`,

    'notes.md': `# RastamanOS Notes

## About This Portfolio
- Built as a fully interactive browser-based OS
- Features 14+ applications
- Vanilla JS, no frameworks

## Quick Tips
- Double-click desktop icons to open apps
- Ctrl+Alt+T opens terminal
- Drag windows by the title bar
- Right-click for context menu

## TODO
- [ ] Add more projects
- [ ] Implement file sharing
- [ ] Add dark/light theme toggle
- [x] Build terminal emulator
- [x] Create virtual filesystem`
  };

  window.AppRegistry['text-editor'] = {
    instances: {},

    init(bodyEl, winId) {
      const files = JSON.parse(JSON.stringify(DEFAULT_FILES));
      const fileNames = Object.keys(files);
      let activeFile = fileNames[0];

      bodyEl.innerHTML = `
        <div class="editor-app">
          <div class="editor-tabs">
            ${fileNames.map(name => `
              <button class="editor-tab${name === activeFile ? ' active' : ''}" data-file="${name}">
                <span class="editor-tab-icon">${this._getFileIcon(name)}</span>
                ${name}
              </button>
            `).join('')}
            <div class="editor-actions">
              <button class="editor-save-btn" title="Save to VFS">Save</button>
            </div>
          </div>
          <div class="editor-body">
            <textarea class="editor-textarea" spellcheck="false">${this._escapeHtml(files[activeFile])}</textarea>
          </div>
          <div class="editor-statusbar">
            <span class="editor-status-file">${activeFile}</span>
            <span class="editor-status-lang">${this._getLang(activeFile)}</span>
          </div>
        </div>
      `;

      const app = bodyEl.querySelector('.editor-app');
      const textarea = app.querySelector('.editor-textarea');
      const tabs = app.querySelectorAll('.editor-tab');
      const statusFile = app.querySelector('.editor-status-file');
      const statusLang = app.querySelector('.editor-status-lang');
      const saveBtn = app.querySelector('.editor-save-btn');

      // Tab switching
      const switchTab = (fileName) => {
        // Save current content
        files[activeFile] = textarea.value;

        // Switch
        activeFile = fileName;
        textarea.value = files[activeFile];
        statusFile.textContent = activeFile;
        statusLang.textContent = this._getLang(activeFile);

        tabs.forEach(t => {
          t.classList.toggle('active', t.dataset.file === activeFile);
        });
      };

      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          switchTab(tab.dataset.file);
        });
      });

      // Tab key inserts spaces instead of changing focus
      textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          textarea.value = textarea.value.substring(0, start) + '  ' + textarea.value.substring(end);
          textarea.selectionStart = textarea.selectionEnd = start + 2;
        }
        // Ctrl+S saves
        if (e.ctrlKey && e.key === 's') {
          e.preventDefault();
          saveToVFS();
        }
      });

      // Save to VFS
      const saveToVFS = async () => {
        files[activeFile] = textarea.value;
        const path = `/home/rastaman/Documents/${activeFile}`;
        try {
          if (typeof VFS !== 'undefined') {
            await VFS.createFile(path, textarea.value);
            if (typeof NotificationSystem !== 'undefined') {
              NotificationSystem.success('File Saved', `${activeFile} saved to ${path}`);
            }
          }
        } catch (err) {
          if (typeof NotificationSystem !== 'undefined') {
            NotificationSystem.error('Save Failed', err.message);
          }
        }
      };

      saveBtn.addEventListener('click', saveToVFS);

      this.instances[winId] = { files, activeFile };
    },

    _getFileIcon(name) {
      if (name.endsWith('.js')) return '\u{1F7E8}';
      if (name.endsWith('.css')) return '\u{1F7E6}';
      if (name.endsWith('.md')) return '\u{1F4DD}';
      if (name.endsWith('.html')) return '\u{1F7E7}';
      if (name.endsWith('.json')) return '\u{1F7E9}';
      return '\u{1F4C4}';
    },

    _getLang(name) {
      if (name.endsWith('.js')) return 'JavaScript';
      if (name.endsWith('.css')) return 'CSS';
      if (name.endsWith('.md')) return 'Markdown';
      if (name.endsWith('.html')) return 'HTML';
      if (name.endsWith('.json')) return 'JSON';
      return 'Plain Text';
    },

    _escapeHtml(str) {
      return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    },

    destroy(winId) {
      delete this.instances[winId];
    }
  };
})();
