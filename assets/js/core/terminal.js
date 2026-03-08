// Terminal Engine - Command processing for xterm.js
const TerminalEngine = {
  currentDir: '/home/rastaman',
  history: [],
  historyIndex: -1,
  commandBuffer: '',

  COMMANDS: {
    help: 'Show all available commands',
    ls: 'List directory contents',
    cd: 'Change directory',
    pwd: 'Print working directory',
    mkdir: 'Create directory',
    touch: 'Create empty file',
    rm: 'Remove file',
    cat: 'Display file contents',
    clear: 'Clear terminal',
    whoami: 'About me summary',
    skills: 'Skills tree (ASCII)',
    projects: 'List all projects',
    project: 'Open project detail [name]',
    experience: 'Work history timeline',
    contact: 'Contact information',
    social: 'Social media links',
    open: 'Open an OS app [app-name]',
    city: 'Launch RastaCity 3D',
    ps: 'Show running processes',
    kill: 'Kill a process [pid]',
    top: 'System monitor',
    df: 'Disk usage',
    'uname': 'System info',
    history: 'Command history',
    neofetch: 'System info + ASCII art',
    cowsay: 'Cowsay [text]',
    fortune: 'Random dev quote',
    matrix: 'Matrix rain effect',
    snake: 'Play Snake game',
    sudo: 'Nice try'
  },

  async execute(input, term) {
    const trimmed = input.trim();
    if (!trimmed) return;

    this.history.push(trimmed);
    this.historyIndex = this.history.length;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch (cmd) {
      case 'help': return this._help(term);
      case 'ls': return await this._ls(term, args);
      case 'cd': return await this._cd(term, args);
      case 'pwd': return this._pwd(term);
      case 'mkdir': return await this._mkdir(term, args);
      case 'touch': return await this._touch(term, args);
      case 'rm': return await this._rm(term, args);
      case 'cat': return await this._cat(term, args);
      case 'clear': term.clear(); return;
      case 'whoami': return this._whoami(term);
      case 'skills': return this._skills(term);
      case 'projects': return this._projects(term);
      case 'project': return this._project(term, args);
      case 'experience': return this._experience(term);
      case 'contact': return this._contact(term);
      case 'social': return this._social(term);
      case 'open': return this._open(term, args);
      case 'city': Kernel.openApp('city'); term.writeln('\x1b[32mLaunching RastaCity...\x1b[0m'); return;
      case 'ps': return this._ps(term);
      case 'kill': return this._kill(term, args);
      case 'top': Kernel.openApp('system-monitor'); return;
      case 'df': return this._df(term);
      case 'uname': return this._uname(term, args);
      case 'history': return this._history(term);
      case 'neofetch': return this._neofetch(term);
      case 'cowsay': return this._cowsay(term, args.join(' ') || 'Moo!');
      case 'fortune': return this._fortune(term);
      case 'matrix': return this._matrix(term);
      case 'snake': Kernel.openApp('snake'); term.writeln('\x1b[32mLaunching Snake...\x1b[0m'); return;
      case 'sudo': term.writeln('\x1b[33mNice try \uD83D\uDE0F\x1b[0m'); return;
      case 'nano': term.writeln('\x1b[36mUse the Code Editor app instead: open text-editor\x1b[0m'); return;
      case 'exit': return;
      default:
        term.writeln(`\x1b[31mCommand not found: ${cmd}\x1b[0m`);
        term.writeln(`Type \x1b[36mhelp\x1b[0m for available commands.`);
    }
  },

  _help(term) {
    term.writeln('\x1b[1;36m=== RastamanOS Terminal Help ===\x1b[0m');
    term.writeln('');
    const categories = {
      'Navigation': ['ls', 'cd', 'pwd', 'mkdir', 'touch', 'rm', 'cat'],
      'Portfolio': ['whoami', 'skills', 'projects', 'project', 'experience', 'contact', 'social'],
      'System': ['open', 'ps', 'kill', 'top', 'df', 'uname', 'history', 'clear'],
      'Fun': ['city', 'neofetch', 'cowsay', 'fortune', 'matrix', 'snake', 'sudo']
    };
    for (const [cat, cmds] of Object.entries(categories)) {
      term.writeln(`\x1b[33m${cat}:\x1b[0m`);
      cmds.forEach(c => {
        const desc = this.COMMANDS[c] || '';
        term.writeln(`  \x1b[36m${c.padEnd(14)}\x1b[0m ${desc}`);
      });
      term.writeln('');
    }
  },

  async _ls(term, args) {
    const flag = args.includes('-la') || args.includes('-l') || args.includes('-a');
    const targetDir = args.find(a => !a.startsWith('-')) || this.currentDir;
    const resolved = VFS.resolvePath(this.currentDir, targetDir);
    const items = await VFS.listDir(resolved);

    if (items.length === 0) {
      term.writeln('\x1b[2m(empty directory)\x1b[0m');
      return;
    }

    if (flag) {
      items.forEach(item => {
        const isDir = item.type === 'dir';
        const name = VFS.getFileName(item.path);
        const date = new Date(item.modified).toLocaleDateString();
        const perm = isDir ? 'drwxr-xr-x' : '-rw-r--r--';
        const size = item.content ? item.content.length.toString().padStart(6) : '  4096';
        const color = isDir ? '\x1b[1;34m' : '\x1b[0m';
        term.writeln(`${perm}  rastaman  ${size}  ${date}  ${color}${name}\x1b[0m`);
      });
    } else {
      const names = items.map(item => {
        const name = VFS.getFileName(item.path);
        return item.type === 'dir' ? `\x1b[1;34m${name}/\x1b[0m` : name;
      });
      term.writeln(names.join('  '));
    }
  },

  async _cd(term, args) {
    if (!args[0] || args[0] === '~') {
      this.currentDir = '/home/rastaman';
      return;
    }
    const target = VFS.resolvePath(this.currentDir, args[0]);
    const targetDir = target.endsWith('/') ? target : target + '/';
    const exists = await VFS.exists(targetDir);
    if (exists) {
      this.currentDir = target.replace(/\/$/, '');
    } else {
      term.writeln(`\x1b[31mcd: no such directory: ${args[0]}\x1b[0m`);
    }
  },

  _pwd(term) {
    term.writeln(this.currentDir);
  },

  async _mkdir(term, args) {
    if (!args[0]) { term.writeln('\x1b[31mUsage: mkdir <dirname>\x1b[0m'); return; }
    const path = VFS.resolvePath(this.currentDir, args[0]);
    await VFS.createDir(path);
    term.writeln(`\x1b[32mCreated: ${args[0]}/\x1b[0m`);
  },

  async _touch(term, args) {
    if (!args[0]) { term.writeln('\x1b[31mUsage: touch <filename>\x1b[0m'); return; }
    const path = VFS.resolvePath(this.currentDir, args[0]);
    await VFS.createFile(path, '');
    term.writeln(`\x1b[32mCreated: ${args[0]}\x1b[0m`);
  },

  async _rm(term, args) {
    if (!args[0]) { term.writeln('\x1b[31mUsage: rm <filename>\x1b[0m'); return; }
    const path = VFS.resolvePath(this.currentDir, args[0]);
    await VFS.deleteFile(path);
    term.writeln(`\x1b[32mRemoved: ${args[0]}\x1b[0m`);
  },

  async _cat(term, args) {
    if (!args[0]) { term.writeln('\x1b[31mUsage: cat <filename>\x1b[0m'); return; }
    const path = VFS.resolvePath(this.currentDir, args[0]);
    const file = await VFS.readFile(path);
    if (!file) {
      term.writeln(`\x1b[31mcat: no such file: ${args[0]}\x1b[0m`);
    } else {
      term.writeln(file.content || '');
    }
  },

  _whoami(term) {
    term.writeln('');
    term.writeln(`\x1b[1;36m${ABOUT_DATA.name}\x1b[0m`);
    term.writeln(`\x1b[33m${ABOUT_DATA.title}\x1b[0m`);
    term.writeln('');
    term.writeln(ABOUT_DATA.bio.replace(/\n/g, '\r\n'));
    term.writeln('');
    term.writeln(`\x1b[36mYears: \x1b[0m${ABOUT_DATA.stats.yearsExperience}  \x1b[36mProjects: \x1b[0m${ABOUT_DATA.stats.projectsBuilt}  \x1b[36mTech: \x1b[0m${ABOUT_DATA.stats.techMastered}`);
    term.writeln('');
  },

  _skills(term) {
    term.writeln('');
    term.writeln('\x1b[1;36m=== Skills Tree ===\x1b[0m');
    term.writeln('');
    SKILLS_DATA.categories.forEach(cat => {
      term.writeln(`\x1b[33m${cat.name}:\x1b[0m`);
      cat.skills.forEach(s => {
        const filled = Math.round(s.level / 5);
        const bar = '\x1b[32m' + '\u2588'.repeat(filled) + '\x1b[0m' + '\x1b[2m' + '\u2591'.repeat(20 - filled) + '\x1b[0m';
        term.writeln(`  ${s.name.padEnd(18)} ${bar} ${s.level}%`);
      });
      term.writeln('');
    });
  },

  _projects(term) {
    term.writeln('');
    term.writeln('\x1b[1;36m=== Projects ===\x1b[0m');
    term.writeln('');
    PROJECTS_DATA.forEach((p, i) => {
      term.writeln(`\x1b[33m${(i + 1)}. ${p.name}\x1b[0m`);
      term.writeln(`   \x1b[2m${p.description.substring(0, 80)}...\x1b[0m`);
      term.writeln(`   \x1b[36mTech:\x1b[0m ${p.tags.join(', ')}`);
      term.writeln('');
    });
    term.writeln('\x1b[2mUse: project <name> to view details\x1b[0m');
  },

  _project(term, args) {
    const query = args.join(' ').toLowerCase();
    const project = PROJECTS_DATA.find(p => p.name.toLowerCase().includes(query));
    if (!project) {
      term.writeln(`\x1b[31mProject not found. Use 'projects' to list all.\x1b[0m`);
      return;
    }
    term.writeln('');
    term.writeln(`\x1b[1;36m${project.name}\x1b[0m`);
    term.writeln(`\x1b[33mCategory:\x1b[0m ${project.category}`);
    term.writeln(`\x1b[33mDistrict:\x1b[0m ${project.district}`);
    term.writeln('');
    term.writeln(project.description);
    term.writeln('');
    term.writeln(`\x1b[36mTech Stack:\x1b[0m ${project.tags.join(', ')}`);
    term.writeln(`\x1b[36mLive:\x1b[0m ${project.liveUrl}`);
    term.writeln(`\x1b[36mGitHub:\x1b[0m ${project.githubUrl}`);
    term.writeln('');
  },

  _experience(term) {
    term.writeln('');
    term.writeln('\x1b[1;36m=== Experience ===\x1b[0m');
    term.writeln('');
    EXPERIENCE_DATA.forEach(exp => {
      term.writeln(`\x1b[33m${exp.role}\x1b[0m @ \x1b[36m${exp.company}\x1b[0m`);
      term.writeln(`\x1b[2m${exp.dates}\x1b[0m`);
      exp.achievements.forEach(a => {
        term.writeln(`  \x1b[32m>\x1b[0m ${a}`);
      });
      term.writeln('');
    });
  },

  _contact(term) {
    term.writeln('');
    term.writeln('\x1b[1;36m=== Contact ===\x1b[0m');
    term.writeln('');
    term.writeln(`\x1b[36mEmail:    \x1b[0m${CONTACT_DATA.email}`);
    term.writeln(`\x1b[36mTelegram: \x1b[0m${CONTACT_DATA.telegram}`);
    term.writeln(`\x1b[36mGitHub:   \x1b[0m${CONTACT_DATA.github}`);
    term.writeln(`\x1b[36mLinkedIn: \x1b[0m${CONTACT_DATA.linkedin}`);
    term.writeln(`\x1b[36mTwitter:  \x1b[0m${CONTACT_DATA.twitter}`);
    term.writeln('');
  },

  _social(term) {
    this._contact(term);
  },

  _open(term, args) {
    const appName = args[0];
    if (!appName) {
      term.writeln('\x1b[31mUsage: open <app-name>\x1b[0m');
      term.writeln('Available: ' + Object.keys(Kernel.apps).join(', '));
      return;
    }
    if (Kernel.apps[appName]) {
      Kernel.openApp(appName);
      term.writeln(`\x1b[32mOpening ${Kernel.apps[appName].name}...\x1b[0m`);
    } else {
      term.writeln(`\x1b[31mApp not found: ${appName}\x1b[0m`);
      term.writeln('Available: ' + Object.keys(Kernel.apps).join(', '));
    }
  },

  _ps(term) {
    const running = Kernel.getRunningApps();
    term.writeln('');
    term.writeln('\x1b[1mPID    NAME            STATUS\x1b[0m');
    running.forEach(app => {
      term.writeln(`${String(app.pid).padEnd(7)}${app.name.padEnd(16)}\x1b[32mrunning\x1b[0m`);
    });
    if (running.length === 0) term.writeln('\x1b[2mNo processes running\x1b[0m');
    term.writeln('');
  },

  _kill(term, args) {
    const pid = parseInt(args[0]);
    if (isNaN(pid)) { term.writeln('\x1b[31mUsage: kill <pid>\x1b[0m'); return; }
    Kernel.killProcess(pid);
    term.writeln(`\x1b[32mKilled process ${pid}\x1b[0m`);
  },

  _df(term) {
    term.writeln('');
    term.writeln('\x1b[1mFilesystem      Size  Used  Avail Use%  Mounted on\x1b[0m');
    term.writeln('/dev/vfs        256M  42M   214M  16%   /');
    term.writeln('/dev/portfolio  128M  38M    90M  30%   /home/rastaman/Portfolio');
    term.writeln('tmpfs            64M   4M    60M   6%   /tmp');
    term.writeln('');
  },

  _uname(term, args) {
    if (args.includes('-a')) {
      term.writeln('RastamanOS v1.0 Linux-inspired x86_64 Browser/WebKit RastaKernel 1.0.0');
    } else {
      term.writeln('RastamanOS');
    }
  },

  _history(term) {
    this.history.forEach((cmd, i) => {
      term.writeln(`\x1b[2m${String(i + 1).padStart(4)}\x1b[0m  ${cmd}`);
    });
  },

  _neofetch(term) {
    const art = [
      '\x1b[36m   ____           _        ',
      '\x1b[36m  |  _ \\ __ _ ___| |_ __ _ ',
      '\x1b[36m  | |_) / _` / __| __/ _` |',
      '\x1b[36m  |  _ < (_| \\__ \\ || (_| |',
      '\x1b[36m  |_| \\_\\__,_|___/\\__\\__,_|',
      '\x1b[36m  ___  ____                 ',
      '\x1b[36m / _ \\/ ___|                ',
      '\x1b[36m| | | \\___ \\                ',
      '\x1b[36m| |_| |___) |               ',
      '\x1b[36m \\___/|____/                '
    ];
    const info = [
      `\x1b[33mrastaman\x1b[0m@\x1b[33mportfolio\x1b[0m`,
      '---------------------',
      `\x1b[36mOS:\x1b[0m RastamanOS v1.0`,
      `\x1b[36mKernel:\x1b[0m RastaKernel 1.0.0`,
      `\x1b[36mShell:\x1b[0m rastash 1.0`,
      `\x1b[36mResolution:\x1b[0m ${window.innerWidth}x${window.innerHeight}`,
      `\x1b[36mTheme:\x1b[0m ${ThemeSystem.current}`,
      `\x1b[36mTerminal:\x1b[0m xterm.js`,
      `\x1b[36mCPU:\x1b[0m Browser Engine`,
      `\x1b[36mMemory:\x1b[0m ${Math.round(performance.memory?.usedJSHeapSize / 1024 / 1024 || 0)}MB / ${Math.round(performance.memory?.jsHeapSizeLimit / 1024 / 1024 || 256)}MB`
    ];

    term.writeln('');
    for (let i = 0; i < Math.max(art.length, info.length); i++) {
      const a = art[i] || '                            ';
      const b = info[i] || '';
      term.writeln(`${a}  ${b}`);
    }
    term.writeln('');
    // Color blocks
    let blocks = '';
    [0, 1, 2, 3, 4, 5, 6, 7].forEach(c => { blocks += `\x1b[4${c}m   `; });
    term.writeln(blocks + '\x1b[0m');
    blocks = '';
    [0, 1, 2, 3, 4, 5, 6, 7].forEach(c => { blocks += `\x1b[10${c}m   `; });
    term.writeln(blocks + '\x1b[0m');
    term.writeln('');
  },

  _cowsay(term, text) {
    const border = '-'.repeat(text.length + 2);
    term.writeln(` ${border}`);
    term.writeln(`< ${text} >`);
    term.writeln(` ${border}`);
    term.writeln('        \\   ^__^');
    term.writeln('         \\  (oo)\\_______');
    term.writeln('            (__)\\       )\\/\\');
    term.writeln('                ||----w |');
    term.writeln('                ||     ||');
  },

  _fortune(term) {
    const quotes = [
      '"Any sufficiently advanced technology is indistinguishable from magic." - Arthur C. Clarke',
      '"First, solve the problem. Then, write the code." - John Johnson',
      '"The best way to predict the future is to invent it." - Alan Kay',
      '"Code is like humor. When you have to explain it, it\'s bad." - Cory House',
      '"In crypto we trust, in code we verify." - Anonymous',
      '"The only way to do great work is to love what you do." - Steve Jobs',
      '"Talk is cheap. Show me the code." - Linus Torvalds',
      '"Move fast and break things. Unless you\'re building smart contracts." - Every Web3 Dev',
      '"Machine learning is the new electricity." - Andrew Ng',
      '"The blockchain does not care about your feelings." - Unknown'
    ];
    term.writeln('');
    term.writeln(`\x1b[33m${quotes[Math.floor(Math.random() * quotes.length)]}\x1b[0m`);
    term.writeln('');
  },

  _matrix(term) {
    term.writeln('\x1b[32mInitiating Matrix rain... (press any key to stop)\x1b[0m');
    // Simple matrix effect in terminal
    let running = true;
    const stop = () => { running = false; };
    term.onKey(stop);
    const interval = setInterval(() => {
      if (!running) { clearInterval(interval); return; }
      let line = '';
      for (let i = 0; i < 60; i++) {
        const r = Math.random();
        if (r > 0.7) {
          line += `\x1b[32m${String.fromCharCode(0x30A0 + Math.random() * 96)}\x1b[0m`;
        } else if (r > 0.5) {
          line += `\x1b[2;32m${Math.round(Math.random())}\x1b[0m`;
        } else {
          line += ' ';
        }
      }
      term.writeln(line);
    }, 50);
    setTimeout(() => { running = false; clearInterval(interval); }, 10000);
  },

  getPrompt() {
    const dir = this.currentDir.replace('/home/rastaman', '~');
    return `\x1b[32mrastaman\x1b[0m@\x1b[36mportfolio\x1b[0m:\x1b[33m${dir}\x1b[0m$ `;
  },

  getCompletions(partial) {
    const allCommands = Object.keys(this.COMMANDS);
    const appNames = Object.keys(Kernel.apps);
    const all = [...allCommands, ...appNames];
    return all.filter(c => c.startsWith(partial));
  }
};
