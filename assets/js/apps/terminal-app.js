// Terminal App - xterm.js wrapper for RastamanOS
(function () {
  const terminals = {};

  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['terminal'] = {
    init(bodyEl, winId) {
      const container = document.createElement('div');
      container.className = 'terminal-container';
      container.style.width = '100%';
      container.style.height = '100%';
      bodyEl.appendChild(container);

      const fitAddon = new FitAddon.FitAddon();
      const term = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: '"Fira Code", "Cascadia Code", "JetBrains Mono", monospace',
        theme: {
          background: '#0a0a0a',
          foreground: '#e0e0e0',
          cursor: '#00ff88',
          cursorAccent: '#0a0a0a',
          selectionBackground: 'rgba(0, 212, 255, 0.3)',
          black: '#1a1a2e',
          red: '#ff4444',
          green: '#00ff88',
          yellow: '#ffbb33',
          blue: '#00d4ff',
          magenta: '#ff44ff',
          cyan: '#00d4ff',
          white: '#e0e0e0',
          brightBlack: '#555555',
          brightRed: '#ff6666',
          brightGreen: '#33ff99',
          brightYellow: '#ffcc66',
          brightBlue: '#33ddff',
          brightMagenta: '#ff66ff',
          brightCyan: '#33ddff',
          brightWhite: '#ffffff'
        },
        allowTransparency: true,
        scrollback: 1000
      });

      term.loadAddon(fitAddon);
      term.open(container);

      try {
        fitAddon.fit();
      } catch (_) { /* container may not be sized yet */ }

      // Mobile: ensure xterm's hidden textarea gets focus on tap for keyboard
      const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (isMobile) {
        container.addEventListener('touchstart', () => {
          const textarea = container.querySelector('.xterm-helper-textarea');
          if (textarea) {
            textarea.setAttribute('inputmode', 'text');
            textarea.style.fontSize = '16px'; // prevent iOS zoom
            textarea.focus();
          } else {
            term.focus();
          }
        });
      }

      // Instance state
      const state = {
        term,
        fitAddon,
        commandBuffer: '',
        historyIndex: -1,
        cursorPos: 0,
        resizeObserver: null
      };

      terminals[winId] = state;

      // Welcome message
      term.writeln('\x1b[1;36m  ____           _        ');
      term.writeln('  |  _ \\ __ _ ___| |_ __ _ ');
      term.writeln('  | |_) / _` / __| __/ _` |');
      term.writeln('  |  _ < (_| \\__ \\ || (_| |');
      term.writeln('  |_| \\_\\__,_|___/\\__\\__,_|');
      term.writeln('   ___  ____                ');
      term.writeln('  / _ \\/ ___|               ');
      term.writeln(' | | | \\___ \\               ');
      term.writeln(' | |_| |___) |              ');
      term.writeln('  \\___/|____/\x1b[0m              ');
      term.writeln('');
      term.writeln('\x1b[33mRastamanOS Terminal v1.0\x1b[0m');
      term.writeln('Type \x1b[36mhelp\x1b[0m for available commands.');
      term.writeln('');

      _writePrompt(state);

      // Handle key input
      term.onKey(({ key, domEvent }) => {
        const ev = domEvent;
        const code = ev.keyCode;

        // Ctrl+C - cancel current line
        if (ev.ctrlKey && code === 67) {
          term.write('^C');
          state.commandBuffer = '';
          state.cursorPos = 0;
          term.writeln('');
          _writePrompt(state);
          return;
        }

        // Ctrl+L - clear
        if (ev.ctrlKey && code === 76) {
          term.clear();
          _writePrompt(state);
          return;
        }

        // Enter
        if (code === 13) {
          term.writeln('');
          const cmd = state.commandBuffer;
          state.commandBuffer = '';
          state.cursorPos = 0;
          if (cmd.trim()) {
            TerminalEngine.execute(cmd, term).then(() => {
              _writePrompt(state);
            });
          } else {
            _writePrompt(state);
          }
          return;
        }

        // Backspace
        if (code === 8) {
          if (state.cursorPos > 0) {
            const before = state.commandBuffer.slice(0, state.cursorPos - 1);
            const after = state.commandBuffer.slice(state.cursorPos);
            state.commandBuffer = before + after;
            state.cursorPos--;
            // Rewrite line from cursor
            term.write('\b');
            term.write(after + ' ');
            // Move cursor back
            for (let i = 0; i < after.length + 1; i++) {
              term.write('\b');
            }
          }
          return;
        }

        // Delete key
        if (code === 46) {
          if (state.cursorPos < state.commandBuffer.length) {
            const before = state.commandBuffer.slice(0, state.cursorPos);
            const after = state.commandBuffer.slice(state.cursorPos + 1);
            state.commandBuffer = before + after;
            term.write(after + ' ');
            for (let i = 0; i < after.length + 1; i++) {
              term.write('\b');
            }
          }
          return;
        }

        // Tab - completion
        if (code === 9) {
          ev.preventDefault();
          const parts = state.commandBuffer.split(/\s+/);
          const partial = parts[parts.length - 1];
          if (partial) {
            const completions = TerminalEngine.getCompletions(partial);
            if (completions.length === 1) {
              const remaining = completions[0].slice(partial.length);
              state.commandBuffer += remaining + ' ';
              state.cursorPos += remaining.length + 1;
              term.write(remaining + ' ');
            } else if (completions.length > 1) {
              term.writeln('');
              term.writeln(completions.join('  '));
              _writePrompt(state);
              term.write(state.commandBuffer);
            }
          }
          return;
        }

        // Up arrow - history previous
        if (code === 38) {
          const history = TerminalEngine.history;
          if (history.length === 0) return;
          if (state.historyIndex === -1) {
            state.historyIndex = history.length - 1;
          } else if (state.historyIndex > 0) {
            state.historyIndex--;
          }
          _replaceInput(state, history[state.historyIndex]);
          return;
        }

        // Down arrow - history next
        if (code === 40) {
          const history = TerminalEngine.history;
          if (state.historyIndex === -1) return;
          if (state.historyIndex < history.length - 1) {
            state.historyIndex++;
            _replaceInput(state, history[state.historyIndex]);
          } else {
            state.historyIndex = -1;
            _replaceInput(state, '');
          }
          return;
        }

        // Left arrow
        if (code === 37) {
          if (state.cursorPos > 0) {
            state.cursorPos--;
            term.write(key);
          }
          return;
        }

        // Right arrow
        if (code === 39) {
          if (state.cursorPos < state.commandBuffer.length) {
            state.cursorPos++;
            term.write(key);
          }
          return;
        }

        // Home
        if (code === 36) {
          while (state.cursorPos > 0) {
            term.write('\x1b[D');
            state.cursorPos--;
          }
          return;
        }

        // End
        if (code === 35) {
          while (state.cursorPos < state.commandBuffer.length) {
            term.write('\x1b[C');
            state.cursorPos++;
          }
          return;
        }

        // Ignore other control/meta keys
        if (ev.ctrlKey || ev.altKey || ev.metaKey) return;

        // Printable character
        if (key.length === 1 && code >= 32) {
          const before = state.commandBuffer.slice(0, state.cursorPos);
          const after = state.commandBuffer.slice(state.cursorPos);
          state.commandBuffer = before + key + after;
          state.cursorPos++;
          term.write(key + after);
          // Move cursor back to correct position
          for (let i = 0; i < after.length; i++) {
            term.write('\b');
          }
        }
      });

      // Handle paste
      term.onData((data) => {
        // Only handle pasted data (multi-char), single chars handled by onKey
        if (data.length > 1 && data.charCodeAt(0) >= 32) {
          // Filter out escape sequences
          const cleaned = data.replace(/[\x00-\x1f]/g, '');
          if (cleaned.length > 0) {
            state.commandBuffer =
              state.commandBuffer.slice(0, state.cursorPos) +
              cleaned +
              state.commandBuffer.slice(state.cursorPos);
            state.cursorPos += cleaned.length;
            // Redraw from cursor
            const after = state.commandBuffer.slice(state.cursorPos);
            term.write(cleaned + after);
            for (let i = 0; i < after.length; i++) {
              term.write('\b');
            }
          }
        }
      });

      // Auto-fit on resize
      state.resizeObserver = new ResizeObserver(() => {
        try {
          fitAddon.fit();
        } catch (_) { /* ignore */ }
      });
      state.resizeObserver.observe(container);

      // Delayed initial fit for when window finishes opening animation
      setTimeout(() => {
        try { fitAddon.fit(); } catch (_) { /* ignore */ }
      }, 350);
    },

    destroy(winId) {
      const state = terminals[winId];
      if (!state) return;
      if (state.resizeObserver) {
        state.resizeObserver.disconnect();
      }
      state.term.dispose();
      delete terminals[winId];
    }
  };

  function _writePrompt(state) {
    state.term.write(TerminalEngine.getPrompt());
    state.historyIndex = -1;
  }

  function _replaceInput(state, newInput) {
    // Clear current input from display
    // Move cursor to end of current buffer
    while (state.cursorPos < state.commandBuffer.length) {
      state.term.write('\x1b[C');
      state.cursorPos++;
    }
    // Backspace over entire buffer
    for (let i = 0; i < state.commandBuffer.length; i++) {
      state.term.write('\b \b');
    }
    // Write new input
    state.commandBuffer = newInput;
    state.cursorPos = newInput.length;
    state.term.write(newInput);
  }
})();
