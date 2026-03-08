// Hire Me App - Fake terminal script that redirects to Telegram
(function () {
  const instances = {};

  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['hire-me'] = {
    init(bodyEl, winId) {
      const state = { timeouts: [], currentLine: 0 };
      instances[winId] = state;

      bodyEl.style.background = '#0a0a0a';
      bodyEl.style.overflow = 'hidden';

      bodyEl.innerHTML = `
        <div class="hire-terminal" id="hire-term-${winId}" style="
          width: 100%; height: 100%; padding: 16px; overflow-y: auto;
          font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
          font-size: 13px; line-height: 1.8; color: #e0e0e0;
          -webkit-overflow-scrolling: touch;
        ">
          <div id="hire-output-${winId}"></div>
          <div id="hire-cursor-${winId}" style="display: inline-block;">
            <span style="color: #00ff88;">$</span>
            <span style="border-right: 2px solid #00ff88; animation: hireBlink 1s step-end infinite; padding-right: 2px;">&nbsp;</span>
          </div>
        </div>
        <style>
          @keyframes hireBlink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
          .hire-success { color: #00ff88; }
          .hire-info { color: #00d4ff; }
          .hire-warn { color: #ffbb33; }
          .hire-accent { color: #ff44ff; }
          .hire-dim { color: #555; }
          .hire-bold { font-weight: 700; }
          .hire-link {
            color: #00d4ff; text-decoration: underline; cursor: pointer;
            transition: color 0.2s;
          }
          .hire-link:hover { color: #33ddff; }
          .hire-btn {
            display: inline-block; margin-top: 16px; padding: 12px 32px;
            background: linear-gradient(135deg, #00d4ff, #00ff88);
            color: #000; border: none; border-radius: 8px;
            font-family: 'JetBrains Mono', monospace; font-size: 14px;
            font-weight: 700; cursor: pointer; text-decoration: none;
            transition: transform 0.2s, box-shadow 0.2s;
          }
          .hire-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(0,212,255,0.35);
          }
          .hire-bar { display: inline-block; min-width: 200px; }
          .hire-divider { color: #333; }
        </style>
      `;

      const output = document.getElementById(`hire-output-${winId}`);
      const cursor = document.getElementById(`hire-cursor-${winId}`);
      const container = document.getElementById(`hire-term-${winId}`);

      const lines = [
        { text: '<span class="hire-dim">#!/bin/bash</span>', delay: 300 },
        { text: '<span class="hire-dim"># hire_rastaman.sh - v2.0</span>', delay: 200 },
        { text: '', delay: 100 },
        { text: '<span class="hire-success">$</span> ./check_availability.sh', delay: 400 },
        { text: '<span class="hire-info">[INFO]</span> Checking developer status...', delay: 600 },
        { text: '<span class="hire-success">[OK]</span> Status: <span class="hire-success hire-bold">AVAILABLE FOR HIRE</span> ✅', delay: 500 },
        { text: '', delay: 100 },
        { text: '<span class="hire-success">$</span> cat skills.json | jq \'.top\'', delay: 400 },
        { text: '<span class="hire-info">{</span>', delay: 200 },
        { text: '  <span class="hire-warn">"fullstack"</span>: <span class="hire-accent">["React", "Next.js", "Node.js", "Python", "TypeScript"]</span>,', delay: 150 },
        { text: '  <span class="hire-warn">"web3"</span>:      <span class="hire-accent">["Solidity", "ethers.js", "DeFi", "Smart Contracts"]</span>,', delay: 150 },
        { text: '  <span class="hire-warn">"ml_ai"</span>:     <span class="hire-accent">["TensorFlow", "PyTorch", "NLP", "Computer Vision"]</span>,', delay: 150 },
        { text: '  <span class="hire-warn">"devops"</span>:    <span class="hire-accent">["Docker", "AWS", "CI/CD", "Linux"]</span>', delay: 150 },
        { text: '<span class="hire-info">}</span>', delay: 200 },
        { text: '', delay: 100 },
        { text: '<span class="hire-success">$</span> run_diagnostics --verbose', delay: 400 },
        { text: '<span class="hire-info">[SCAN]</span> Problem solving ....... <span class="hire-success">████████████████████ 98%</span>', delay: 350 },
        { text: '<span class="hire-info">[SCAN]</span> Communication ........ <span class="hire-success">███████████████████░ 95%</span>', delay: 300 },
        { text: '<span class="hire-info">[SCAN]</span> Code quality ......... <span class="hire-success">████████████████████ 97%</span>', delay: 300 },
        { text: '<span class="hire-info">[SCAN]</span> Deadline adherence ... <span class="hire-success">███████████████████░ 96%</span>', delay: 300 },
        { text: '<span class="hire-info">[SCAN]</span> Coffee consumption ... <span class="hire-warn">████████████████████ 100%</span> ☕', delay: 300 },
        { text: '', delay: 100 },
        { text: '<span class="hire-success">$</span> echo $CONTACT_INFO', delay: 400 },
        { text: '<span class="hire-divider">━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</span>', delay: 200 },
        { text: '  <span class="hire-bold" style="font-size:1.1em;">📬 Ready to build something amazing?</span>', delay: 300 },
        { text: '', delay: 100 },
        { text: '  <span class="hire-info">Telegram:</span> <a class="hire-link" href="https://t.me/rastaashu" target="_blank" rel="noopener">@rastaashu</a>', delay: 200 },
        { text: '<span class="hire-divider">━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</span>', delay: 200 },
        { text: '', delay: 100 },
        { text: '<span class="hire-success">$</span> open_telegram --direct', delay: 500 },
        { text: '<span class="hire-info">[LAUNCH]</span> Opening Telegram in 3...', delay: 800 },
        { text: '<span class="hire-info">[LAUNCH]</span> Opening Telegram in 2...', delay: 800 },
        { text: '<span class="hire-info">[LAUNCH]</span> Opening Telegram in 1...', delay: 800 },
        { text: '<span class="hire-success">[DONE]</span> <span class="hire-bold">Connection established! 🚀</span>', delay: 400, action: 'redirect' },
        { text: '', delay: 200 },
        { text: '<span class="hire-dim">// Didn\'t redirect? Click below:</span>', delay: 300 },
        { text: '<a class="hire-btn" href="https://t.me/rastaashu" target="_blank" rel="noopener">💬 Message on Telegram</a>', delay: 100 },
      ];

      function typeLine(idx) {
        if (idx >= lines.length) {
          cursor.style.display = 'none';
          return;
        }
        if (!instances[winId]) return; // destroyed

        const line = lines[idx];
        const div = document.createElement('div');
        div.innerHTML = line.text;
        div.style.opacity = '0';
        output.appendChild(div);

        gsap.to(div, { opacity: 1, duration: 0.15 });
        container.scrollTop = container.scrollHeight;

        if (line.action === 'redirect') {
          const t = setTimeout(() => {
            window.open('https://t.me/rastaashu', '_blank', 'noopener');
          }, 200);
          state.timeouts.push(t);
        }

        const t = setTimeout(() => typeLine(idx + 1), line.delay);
        state.timeouts.push(t);
      }

      // Start typing after a short delay
      const startTimeout = setTimeout(() => typeLine(0), 500);
      state.timeouts.push(startTimeout);
    },

    destroy(winId) {
      const state = instances[winId];
      if (state) {
        state.timeouts.forEach(t => clearTimeout(t));
        delete instances[winId];
      }
    }
  };
})();
