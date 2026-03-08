// Virtual File System (IndexedDB)
const VFS = {
  db: null,
  DB_NAME: 'RastamanOS_FS',
  STORE_NAME: 'files',

  async init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          db.createObjectStore(this.STORE_NAME, { keyPath: 'path' });
        }
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        this._seedDefaults().then(resolve);
      };
      req.onerror = () => reject(req.error);
    });
  },

  async _seedDefaults() {
    const exists = await this.readFile('/home/rastaman/.initialized');
    if (exists) return;

    const defaults = [
      { path: '/home/rastaman/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Desktop/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Documents/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Documents/Resume.pdf', type: 'file', content: 'Open Portfolio app to view resume.', created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Documents/Projects/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Documents/Skills.txt', type: 'file', content: SKILLS_DATA.categories.map(c => `${c.name}:\n${c.skills.map(s => `  ${s.name}: ${s.level}%`).join('\n')}`).join('\n\n'), created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Downloads/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Pictures/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Pictures/Screenshots/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Portfolio/', type: 'dir', content: null, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Portfolio/About.md', type: 'file', content: `# ${ABOUT_DATA.name}\n\n${ABOUT_DATA.bio}\n\nRoles: ${ABOUT_DATA.roles.join(', ')}`, created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/Portfolio/Experience.md', type: 'file', content: EXPERIENCE_DATA.map(e => `## ${e.role} @ ${e.company}\n${e.dates}\n${e.achievements.map(a => `- ${a}`).join('\n')}`).join('\n\n'), created: Date.now(), modified: Date.now() },
      { path: '/home/rastaman/.initialized', type: 'file', content: '1', created: Date.now(), modified: Date.now() }
    ];

    // Add project files
    PROJECTS_DATA.forEach(p => {
      defaults.push({
        path: `/home/rastaman/Documents/Projects/${p.name.replace(/[^a-zA-Z0-9 ]/g, '')}.md`,
        type: 'file',
        content: `# ${p.name}\n\n${p.description}\n\nTech: ${p.tags.join(', ')}\nLive: ${p.liveUrl}\nGitHub: ${p.githubUrl}`,
        created: Date.now(),
        modified: Date.now()
      });
    });

    for (const file of defaults) {
      await this.writeFile(file);
    }
  },

  async writeFile(fileObj) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, 'readwrite');
      tx.objectStore(this.STORE_NAME).put(fileObj);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  },

  async readFile(path) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, 'readonly');
      const req = tx.objectStore(this.STORE_NAME).get(path);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async deleteFile(path) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, 'readwrite');
      tx.objectStore(this.STORE_NAME).delete(path);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  },

  async listDir(dirPath) {
    if (!dirPath.endsWith('/')) dirPath += '/';
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, 'readonly');
      const store = tx.objectStore(this.STORE_NAME);
      const results = [];
      const req = store.openCursor();
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          const p = cursor.value.path;
          if (p.startsWith(dirPath) && p !== dirPath) {
            const rest = p.slice(dirPath.length);
            // Only direct children (not nested)
            const parts = rest.split('/').filter(Boolean);
            if (parts.length === 1 || (parts.length === 1 && rest.endsWith('/'))) {
              results.push(cursor.value);
            } else if (parts.length >= 1 && rest.endsWith('/') && rest.split('/').filter(Boolean).length === 1) {
              results.push(cursor.value);
            } else if (parts.length === 1) {
              results.push(cursor.value);
            }
          }
          cursor.continue();
        } else {
          // Deduplicate
          const seen = new Set();
          const deduped = [];
          for (const r of results) {
            if (!seen.has(r.path)) {
              seen.add(r.path);
              deduped.push(r);
            }
          }
          resolve(deduped);
        }
      };
      req.onerror = () => reject(req.error);
    });
  },

  async exists(path) {
    const f = await this.readFile(path);
    return f !== null;
  },

  async createDir(path) {
    if (!path.endsWith('/')) path += '/';
    await this.writeFile({
      path,
      type: 'dir',
      content: null,
      created: Date.now(),
      modified: Date.now()
    });
  },

  async createFile(path, content = '') {
    await this.writeFile({
      path,
      type: 'file',
      content,
      created: Date.now(),
      modified: Date.now()
    });
  },

  resolvePath(current, target) {
    if (target.startsWith('/')) return target;
    if (target === '~' || target.startsWith('~/')) {
      return '/home/rastaman' + target.slice(1);
    }
    let parts = current.replace(/\/$/, '').split('/');
    const targetParts = target.split('/');
    for (const p of targetParts) {
      if (p === '..') {
        parts.pop();
      } else if (p !== '.' && p !== '') {
        parts.push(p);
      }
    }
    return parts.join('/');
  },

  getFileName(path) {
    return path.replace(/\/$/, '').split('/').pop();
  },

  async clearAll() {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, 'readwrite');
      tx.objectStore(this.STORE_NAME).clear();
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }
};
