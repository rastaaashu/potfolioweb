// Task Manager App - Full OS-style process/performance manager
(function () {
  window.AppRegistry = window.AppRegistry || {};

  // Shared app history tracking (persists across instances)
  const appHistory = {};

  // Fake startup apps list
  const startupApps = [
    { name: 'RastaCloud Sync', publisher: 'RastamanOS', impact: 'Low', enabled: true },
    { name: 'Discord', publisher: 'Discord Inc.', impact: 'High', enabled: true },
    { name: 'Spotify', publisher: 'Spotify AB', impact: 'Medium', enabled: true },
    { name: 'Steam Client', publisher: 'Valve', impact: 'High', enabled: false },
    { name: 'OneDrive', publisher: 'Microsoft', impact: 'Medium', enabled: true },
    { name: 'Slack', publisher: 'Salesforce', impact: 'Medium', enabled: false },
    { name: 'Docker Desktop', publisher: 'Docker Inc.', impact: 'High', enabled: false },
    { name: 'Node.js Watcher', publisher: 'OpenJS', impact: 'Low', enabled: true },
  ];

  window.AppRegistry['task-manager'] = {
    instances: {},

    init(bodyEl, winId) {
      // ── Per-process simulated data that persists between updates ──
      const processData = {};

      function getOrCreateProcessData(pid, name) {
        if (!processData[pid]) {
          processData[pid] = {
            cpu: (Math.random() * 8).toFixed(1),
            mem: (Math.random() * 120 + 10).toFixed(1),
            disk: (Math.random() * 2).toFixed(1),
            network: (Math.random() * 0.5).toFixed(2),
            threads: Math.floor(Math.random() * 24 + 2),
            handles: Math.floor(Math.random() * 600 + 40),
            status: 'Running',
            basePriority: 'Normal',
          };
        }
        // Smooth drift for CPU
        const p = processData[pid];
        p.cpu = Math.max(0, Math.min(100, parseFloat(p.cpu) + (Math.random() - 0.5) * 4)).toFixed(1);
        p.mem = Math.max(5, parseFloat(p.mem) + (Math.random() - 0.5) * 3).toFixed(1);
        p.disk = Math.max(0, parseFloat(p.disk) + (Math.random() - 0.5) * 0.5).toFixed(1);
        p.network = Math.max(0, parseFloat(p.network) + (Math.random() - 0.5) * 0.2).toFixed(2);
        return p;
      }

      // ── Simulated system-level processes ──
      const systemProcesses = [
        { pid: 0, name: 'System Idle Process', appId: '_system' },
        { pid: 4, name: 'System', appId: '_system' },
        { pid: 88, name: 'smss.exe', appId: '_system' },
        { pid: 132, name: 'csrss.exe', appId: '_system' },
        { pid: 276, name: 'wininit.exe', appId: '_system' },
        { pid: 340, name: 'services.exe', appId: '_system' },
        { pid: 456, name: 'svchost.exe', appId: '_system' },
        { pid: 512, name: 'rastaman-compositor', appId: '_system' },
        { pid: 600, name: 'rastaman-kernel', appId: '_system' },
        { pid: 720, name: 'rastaman-desktop', appId: '_system' },
      ];

      // ── Chart history arrays ──
      const cpuHistory = new Array(60).fill(0);
      const memHistory = new Array(60).fill(0);
      const gpuHistory = new Array(60).fill(0);
      const diskHistory = new Array(60).fill(0);
      const netSentHistory = new Array(60).fill(0);
      const netRecvHistory = new Array(60).fill(0);

      let activeTab = 'processes';
      let sortCol = 'cpu';
      let sortAsc = false;

      // ── Inject scoped styles ──
      const style = document.createElement('style');
      style.id = `tm-style-${winId}`;
      style.textContent = `
        .tm-app {
          display: flex;
          flex-direction: column;
          height: 100%;
          font-family: var(--font-sans, 'Segoe UI', sans-serif);
          color: var(--text-primary, #ededf0);
          background: var(--bg-window, rgba(18,18,30,0.82));
          overflow: hidden;
          user-select: none;
        }

        /* ── Tab Bar ── */
        .tm-tabs {
          display: flex;
          background: rgba(255,255,255,0.02);
          border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
          flex-shrink: 0;
        }
        .tm-tab {
          padding: 8px 16px;
          font-size: 12px;
          font-weight: 500;
          color: var(--text-secondary, #7a7a8e);
          cursor: pointer;
          border-bottom: 2px solid transparent;
          transition: color 0.2s, border-color 0.2s, background 0.2s;
          white-space: nowrap;
        }
        .tm-tab:hover {
          color: var(--text-primary, #ededf0);
          background: var(--surface-hover, rgba(255,255,255,0.06));
        }
        .tm-tab.active {
          color: var(--accent-primary, #00d4ff);
          border-bottom-color: var(--accent-primary, #00d4ff);
        }

        /* ── Tab Content ── */
        .tm-content {
          flex: 1;
          overflow: auto;
          position: relative;
        }
        .tm-panel { display: none; height: 100%; flex-direction: column; }
        .tm-panel.active { display: flex; }

        /* ── Process Table ── */
        .tm-table-wrap {
          flex: 1;
          overflow: auto;
        }
        .tm-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11.5px;
          table-layout: fixed;
        }
        .tm-table th {
          position: sticky;
          top: 0;
          background: var(--bg-secondary, #111118);
          color: var(--text-secondary, #7a7a8e);
          font-weight: 600;
          text-align: left;
          padding: 6px 10px;
          font-size: 10.5px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
          cursor: pointer;
          white-space: nowrap;
          z-index: 2;
        }
        .tm-table th:hover {
          color: var(--text-primary, #ededf0);
        }
        .tm-table th.sorted {
          color: var(--accent-primary, #00d4ff);
        }
        .tm-table th.sorted::after {
          content: '';
          display: inline-block;
          width: 0; height: 0;
          margin-left: 4px;
          vertical-align: middle;
          border-left: 4px solid transparent;
          border-right: 4px solid transparent;
        }
        .tm-table th.sorted.asc::after {
          border-bottom: 5px solid var(--accent-primary, #00d4ff);
        }
        .tm-table th.sorted.desc::after {
          border-top: 5px solid var(--accent-primary, #00d4ff);
        }
        .tm-table td {
          padding: 5px 10px;
          border-bottom: 1px solid rgba(255,255,255,0.03);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-family: var(--font-mono, 'SF Mono', monospace);
          font-size: 11px;
        }
        .tm-table tr:hover {
          background: var(--surface-hover, rgba(255,255,255,0.06));
        }
        .tm-table tr.selected {
          background: rgba(var(--accent-rgb, 0,212,255), 0.12);
        }

        /* ── Status badge ── */
        .tm-status {
          display: inline-block;
          padding: 1px 6px;
          border-radius: 3px;
          font-size: 10px;
          font-weight: 600;
        }
        .tm-status.running { color: var(--accent-secondary, #00ff88); background: rgba(0,255,136,0.1); }
        .tm-status.suspended { color: #ffaa00; background: rgba(255,170,0,0.1); }
        .tm-status.system { color: var(--text-tertiary, #4a4a5a); background: rgba(255,255,255,0.04); }

        /* ── End Task button ── */
        .tm-footer {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-top: 1px solid var(--border, rgba(255,255,255,0.08));
          background: rgba(255,255,255,0.02);
          flex-shrink: 0;
        }
        .tm-btn {
          padding: 5px 16px;
          border: 1px solid var(--border-strong, rgba(255,255,255,0.14));
          border-radius: 4px;
          background: rgba(255,255,255,0.05);
          color: var(--text-primary, #ededf0);
          font-size: 11.5px;
          font-family: var(--font-sans, 'Segoe UI', sans-serif);
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }
        .tm-btn:hover {
          background: rgba(255,255,255,0.1);
          border-color: var(--accent-primary, #00d4ff);
        }
        .tm-btn.danger {
          border-color: rgba(255,80,80,0.4);
          color: #ff5050;
        }
        .tm-btn.danger:hover {
          background: rgba(255,80,80,0.15);
          border-color: #ff5050;
        }
        .tm-btn:disabled {
          opacity: 0.35;
          pointer-events: none;
        }

        /* ── Performance Tab ── */
        .tm-perf {
          display: grid;
          grid-template-columns: 1fr 1fr;
          grid-template-rows: 1fr 1fr;
          gap: 8px;
          padding: 8px;
          height: 100%;
          min-height: 300px;
        }
        .tm-perf-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border, rgba(255,255,255,0.08));
          border-radius: 6px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .tm-perf-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 6px;
          flex-shrink: 0;
        }
        .tm-perf-title {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary, #7a7a8e);
        }
        .tm-perf-value {
          font-size: 20px;
          font-weight: 700;
          font-family: var(--font-mono, monospace);
        }
        .tm-perf-canvas-wrap {
          flex: 1;
          position: relative;
          min-height: 0;
        }
        .tm-perf-canvas-wrap canvas {
          width: 100%;
          height: 100%;
          display: block;
        }
        .tm-perf-details {
          display: flex;
          gap: 16px;
          margin-top: 6px;
          flex-shrink: 0;
        }
        .tm-perf-detail {
          font-size: 10px;
          color: var(--text-tertiary, #4a4a5a);
        }
        .tm-perf-detail span {
          color: var(--text-secondary, #7a7a8e);
          font-family: var(--font-mono, monospace);
        }

        /* ── App History Tab ── */
        .tm-history-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11.5px;
        }
        .tm-history-table th {
          position: sticky;
          top: 0;
          background: var(--bg-secondary, #111118);
          color: var(--text-secondary, #7a7a8e);
          font-weight: 600;
          text-align: left;
          padding: 8px 12px;
          font-size: 10.5px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
        }
        .tm-history-table td {
          padding: 6px 12px;
          border-bottom: 1px solid rgba(255,255,255,0.03);
          font-family: var(--font-mono, monospace);
          font-size: 11px;
        }
        .tm-history-table tr:hover {
          background: var(--surface-hover, rgba(255,255,255,0.06));
        }

        /* ── Startup Tab ── */
        .tm-startup-row {
          display: flex;
          align-items: center;
          padding: 10px 14px;
          border-bottom: 1px solid rgba(255,255,255,0.03);
          transition: background 0.15s;
        }
        .tm-startup-row:hover {
          background: var(--surface-hover, rgba(255,255,255,0.06));
        }
        .tm-startup-info {
          flex: 1;
        }
        .tm-startup-name {
          font-size: 12.5px;
          font-weight: 500;
          color: var(--text-primary, #ededf0);
        }
        .tm-startup-pub {
          font-size: 10.5px;
          color: var(--text-tertiary, #4a4a5a);
          margin-top: 1px;
        }
        .tm-startup-impact {
          font-size: 10.5px;
          width: 60px;
          text-align: center;
          color: var(--text-secondary, #7a7a8e);
        }
        .tm-startup-impact.high { color: #ff5050; }
        .tm-startup-impact.medium { color: #ffaa00; }
        .tm-startup-impact.low { color: var(--accent-secondary, #00ff88); }

        /* Toggle switch */
        .tm-toggle {
          position: relative;
          width: 36px;
          height: 18px;
          background: rgba(255,255,255,0.1);
          border-radius: 9px;
          cursor: pointer;
          transition: background 0.2s;
          flex-shrink: 0;
          margin-left: 12px;
        }
        .tm-toggle.on {
          background: rgba(var(--accent-rgb, 0,212,255), 0.5);
        }
        .tm-toggle::after {
          content: '';
          position: absolute;
          width: 14px;
          height: 14px;
          background: var(--text-primary, #ededf0);
          border-radius: 50%;
          top: 2px;
          left: 2px;
          transition: transform 0.2s;
        }
        .tm-toggle.on::after {
          transform: translateX(18px);
        }

        /* ── Scrollbar ── */
        .tm-app ::-webkit-scrollbar { width: 6px; height: 6px; }
        .tm-app ::-webkit-scrollbar-track { background: transparent; }
        .tm-app ::-webkit-scrollbar-thumb {
          background: var(--scrollbar-thumb, rgba(255,255,255,0.12));
          border-radius: 3px;
        }
        .tm-app ::-webkit-scrollbar-thumb:hover {
          background: var(--scrollbar-thumb-hover, rgba(255,255,255,0.22));
        }

        /* ── Summary bar at top of Processes ── */
        .tm-summary {
          display: flex;
          gap: 20px;
          padding: 8px 12px;
          border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
          background: rgba(255,255,255,0.02);
          flex-shrink: 0;
          font-size: 10.5px;
          color: var(--text-secondary, #7a7a8e);
        }
        .tm-summary-val {
          font-family: var(--font-mono, monospace);
          color: var(--text-primary, #ededf0);
          font-weight: 600;
        }

        /* ── CPU color coding ── */
        .tm-cpu-high { color: #ff5050; }
        .tm-cpu-med { color: #ffaa00; }
        .tm-cpu-low { color: var(--text-primary, #ededf0); }
      `;
      document.head.appendChild(style);

      // ── Build HTML ──
      bodyEl.innerHTML = `
        <div class="tm-app">
          <div class="tm-tabs" id="tm-tabs-${winId}">
            <div class="tm-tab active" data-tab="processes">Processes</div>
            <div class="tm-tab" data-tab="performance">Performance</div>
            <div class="tm-tab" data-tab="history">App History</div>
            <div class="tm-tab" data-tab="startup">Startup</div>
            <div class="tm-tab" data-tab="details">Details</div>
          </div>
          <div class="tm-content" id="tm-content-${winId}">
            <!-- Processes Panel -->
            <div class="tm-panel active" data-panel="processes">
              <div class="tm-summary" id="tm-summary-${winId}"></div>
              <div class="tm-table-wrap">
                <table class="tm-table">
                  <thead id="tm-proc-head-${winId}"></thead>
                  <tbody id="tm-proc-body-${winId}"></tbody>
                </table>
              </div>
            </div>
            <!-- Performance Panel -->
            <div class="tm-panel" data-panel="performance">
              <div class="tm-perf" id="tm-perf-${winId}">
                <div class="tm-perf-card">
                  <div class="tm-perf-header">
                    <span class="tm-perf-title">CPU</span>
                    <span class="tm-perf-value" id="tm-cpu-val-${winId}" style="color:var(--accent-primary,#00d4ff)">0%</span>
                  </div>
                  <div class="tm-perf-canvas-wrap"><canvas id="tm-cpu-cv-${winId}"></canvas></div>
                  <div class="tm-perf-details">
                    <div class="tm-perf-detail">Speed: <span id="tm-cpu-speed-${winId}">3.40 GHz</span></div>
                    <div class="tm-perf-detail">Cores: <span>8</span></div>
                    <div class="tm-perf-detail">Threads: <span>16</span></div>
                  </div>
                </div>
                <div class="tm-perf-card">
                  <div class="tm-perf-header">
                    <span class="tm-perf-title">Memory</span>
                    <span class="tm-perf-value" id="tm-mem-val-${winId}" style="color:var(--accent-secondary,#00ff88)">0%</span>
                  </div>
                  <div class="tm-perf-canvas-wrap"><canvas id="tm-mem-cv-${winId}"></canvas></div>
                  <div class="tm-perf-details">
                    <div class="tm-perf-detail">In Use: <span id="tm-mem-used-${winId}">0 GB</span></div>
                    <div class="tm-perf-detail">Available: <span id="tm-mem-free-${winId}">16 GB</span></div>
                    <div class="tm-perf-detail">Total: <span>16.0 GB</span></div>
                  </div>
                </div>
                <div class="tm-perf-card">
                  <div class="tm-perf-header">
                    <span class="tm-perf-title">GPU</span>
                    <span class="tm-perf-value" id="tm-gpu-val-${winId}" style="color:#ff6b6b">0%</span>
                  </div>
                  <div class="tm-perf-canvas-wrap"><canvas id="tm-gpu-cv-${winId}"></canvas></div>
                  <div class="tm-perf-details">
                    <div class="tm-perf-detail">GPU: <span>RTX 4070</span></div>
                    <div class="tm-perf-detail">VRAM: <span id="tm-gpu-vram-${winId}">2.1 / 12 GB</span></div>
                    <div class="tm-perf-detail">Temp: <span id="tm-gpu-temp-${winId}">52 C</span></div>
                  </div>
                </div>
                <div class="tm-perf-card">
                  <div class="tm-perf-header">
                    <span class="tm-perf-title">Disk / Network</span>
                    <span class="tm-perf-value" id="tm-disk-val-${winId}" style="color:#f5c2e7">0%</span>
                  </div>
                  <div class="tm-perf-canvas-wrap"><canvas id="tm-disk-cv-${winId}"></canvas></div>
                  <div class="tm-perf-details">
                    <div class="tm-perf-detail">Read: <span id="tm-disk-read-${winId}">0 MB/s</span></div>
                    <div class="tm-perf-detail">Write: <span id="tm-disk-write-${winId}">0 MB/s</span></div>
                    <div class="tm-perf-detail">Net: <span id="tm-net-val-${winId}">0 Kbps</span></div>
                  </div>
                </div>
              </div>
            </div>
            <!-- App History Panel -->
            <div class="tm-panel" data-panel="history">
              <div class="tm-table-wrap">
                <table class="tm-history-table">
                  <thead>
                    <tr>
                      <th style="width:35%">Name</th>
                      <th style="width:20%">CPU Time</th>
                      <th style="width:20%">Network</th>
                      <th style="width:25%">Last Opened</th>
                    </tr>
                  </thead>
                  <tbody id="tm-history-body-${winId}"></tbody>
                </table>
              </div>
            </div>
            <!-- Startup Panel -->
            <div class="tm-panel" data-panel="startup">
              <div class="tm-table-wrap" id="tm-startup-list-${winId}"></div>
            </div>
            <!-- Details Panel -->
            <div class="tm-panel" data-panel="details">
              <div class="tm-table-wrap">
                <table class="tm-table">
                  <thead id="tm-detail-head-${winId}"></thead>
                  <tbody id="tm-detail-body-${winId}"></tbody>
                </table>
              </div>
            </div>
          </div>
          <div class="tm-footer" id="tm-footer-${winId}">
            <button class="tm-btn danger" id="tm-end-task-${winId}" disabled>End Task</button>
          </div>
        </div>
      `;

      // ── Element refs ──
      const tabBar = document.getElementById(`tm-tabs-${winId}`);
      const contentEl = document.getElementById(`tm-content-${winId}`);
      const summaryEl = document.getElementById(`tm-summary-${winId}`);
      const procHead = document.getElementById(`tm-proc-head-${winId}`);
      const procBody = document.getElementById(`tm-proc-body-${winId}`);
      const endTaskBtn = document.getElementById(`tm-end-task-${winId}`);
      const historyBody = document.getElementById(`tm-history-body-${winId}`);
      const startupList = document.getElementById(`tm-startup-list-${winId}`);
      const detailHead = document.getElementById(`tm-detail-head-${winId}`);
      const detailBody = document.getElementById(`tm-detail-body-${winId}`);

      let selectedPid = null;

      // ── Tab switching ──
      tabBar.addEventListener('click', (e) => {
        const tab = e.target.closest('.tm-tab');
        if (!tab) return;
        const tabName = tab.dataset.tab;
        activeTab = tabName;
        tabBar.querySelectorAll('.tm-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        contentEl.querySelectorAll('.tm-panel').forEach(p => p.classList.remove('active'));
        contentEl.querySelector(`[data-panel="${tabName}"]`).classList.add('active');
        // Show/hide End Task button depending on tab
        const footer = document.getElementById(`tm-footer-${winId}`);
        footer.style.display = (tabName === 'processes' || tabName === 'details') ? '' : 'none';
        updateAll();
      });

      // ── End Task ──
      endTaskBtn.addEventListener('click', () => {
        if (selectedPid !== null && typeof Kernel !== 'undefined') {
          Kernel.killProcess(selectedPid);
          selectedPid = null;
          endTaskBtn.disabled = true;
          updateAll();
        }
      });

      // ── Sort helpers ──
      function setSort(col) {
        if (sortCol === col) {
          sortAsc = !sortAsc;
        } else {
          sortCol = col;
          sortAsc = false;
        }
      }

      // ── Get all processes (real windows + fake system procs) ──
      function getAllProcesses() {
        const real = (typeof Kernel !== 'undefined') ? Kernel.getRunningApps() : [];
        // Enrich real apps with simulated data
        const allProcs = systemProcesses.map(sp => {
          const pd = getOrCreateProcessData(sp.pid, sp.name);
          // System procs use very low resources
          return {
            pid: sp.pid,
            name: sp.name,
            appId: sp.appId,
            winId: null,
            cpu: sp.pid === 0 ? (100 - parseFloat(pd.cpu)).toFixed(1) : (Math.random() * 1.5).toFixed(1),
            mem: sp.pid <= 4 ? '0.1' : (Math.random() * 8 + 0.5).toFixed(1),
            disk: '0.0',
            network: '0.00',
            status: 'Running',
            threads: pd.threads,
            handles: pd.handles,
            priority: sp.pid <= 4 ? 'System' : 'Normal',
            isSystem: true,
          };
        });

        real.forEach(app => {
          const pd = getOrCreateProcessData(app.pid, app.name);
          allProcs.push({
            pid: app.pid,
            name: app.name,
            appId: app.appId,
            winId: app.winId,
            cpu: pd.cpu,
            mem: pd.mem,
            disk: pd.disk,
            network: pd.network,
            status: app.minimized ? 'Suspended' : 'Running',
            threads: pd.threads,
            handles: pd.handles,
            priority: pd.basePriority,
            isSystem: false,
          });

          // Track app history
          if (!appHistory[app.appId]) {
            appHistory[app.appId] = { name: app.name, cpuTime: 0, network: 0, lastOpened: Date.now() };
          }
          appHistory[app.appId].cpuTime += parseFloat(pd.cpu) / 50;
          appHistory[app.appId].network += parseFloat(pd.network);
          appHistory[app.appId].lastOpened = Date.now();
        });

        return allProcs;
      }

      function sortProcesses(procs) {
        const col = sortCol;
        return procs.sort((a, b) => {
          let av, bv;
          if (col === 'pid') { av = a.pid; bv = b.pid; }
          else if (col === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av); }
          else if (col === 'cpu') { av = parseFloat(a.cpu); bv = parseFloat(b.cpu); }
          else if (col === 'mem') { av = parseFloat(a.mem); bv = parseFloat(b.mem); }
          else if (col === 'status') { av = a.status; bv = b.status; return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av); }
          else if (col === 'disk') { av = parseFloat(a.disk); bv = parseFloat(b.disk); }
          else if (col === 'network') { av = parseFloat(a.network); bv = parseFloat(b.network); }
          else { av = a.pid; bv = b.pid; }
          return sortAsc ? av - bv : bv - av;
        });
      }

      function cpuColorClass(val) {
        const n = parseFloat(val);
        if (n > 50) return 'tm-cpu-high';
        if (n > 20) return 'tm-cpu-med';
        return 'tm-cpu-low';
      }

      // ── Render: Processes Tab ──
      function renderProcesses() {
        const procs = sortProcesses(getAllProcesses());

        // Summary
        const totalCpu = procs.reduce((s, p) => s + parseFloat(p.cpu), 0);
        const totalMem = procs.reduce((s, p) => s + parseFloat(p.mem), 0);
        const avgCpu = Math.min(100, totalCpu / procs.length * 3).toFixed(0);
        summaryEl.innerHTML = `
          <span>Processes: <span class="tm-summary-val">${procs.length}</span></span>
          <span>CPU: <span class="tm-summary-val">${avgCpu}%</span></span>
          <span>Memory: <span class="tm-summary-val">${(totalMem / 1024 * 2).toFixed(1)} GB / 16 GB</span></span>
        `;

        // Table header
        const cols = [
          { key: 'pid', label: 'PID', width: '8%' },
          { key: 'name', label: 'Name', width: '32%' },
          { key: 'cpu', label: 'CPU', width: '12%' },
          { key: 'mem', label: 'Memory', width: '14%' },
          { key: 'disk', label: 'Disk', width: '12%' },
          { key: 'network', label: 'Network', width: '12%' },
          { key: 'status', label: 'Status', width: '10%' },
        ];
        procHead.innerHTML = '<tr>' + cols.map(c => {
          const sorted = sortCol === c.key;
          const dir = sorted ? (sortAsc ? 'asc' : 'desc') : '';
          return `<th style="width:${c.width}" class="${sorted ? 'sorted ' + dir : ''}" data-col="${c.key}">${c.label}</th>`;
        }).join('') + '</tr>';

        // Table body
        procBody.innerHTML = procs.map(p => {
          const sel = p.pid === selectedPid ? 'selected' : '';
          const statusClass = p.isSystem ? 'system' : (p.status === 'Suspended' ? 'suspended' : 'running');
          return `<tr class="${sel}" data-pid="${p.pid}">
            <td>${p.pid}</td>
            <td>${p.name}</td>
            <td class="${cpuColorClass(p.cpu)}">${p.cpu}%</td>
            <td>${p.mem} MB</td>
            <td>${p.disk} MB/s</td>
            <td>${p.network} Mbps</td>
            <td><span class="tm-status ${statusClass}">${p.status}</span></td>
          </tr>`;
        }).join('');

        // Click handlers on header
        procHead.querySelectorAll('th').forEach(th => {
          th.addEventListener('click', () => {
            setSort(th.dataset.col);
            renderProcesses();
          });
        });

        // Click handlers on rows
        procBody.querySelectorAll('tr').forEach(tr => {
          tr.addEventListener('click', () => {
            selectedPid = parseInt(tr.dataset.pid);
            endTaskBtn.disabled = false;
            procBody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
            tr.classList.add('selected');
          });
        });
      }

      // ── Render: Performance Tab ──
      function drawChart(canvasId, history, color, fillAlpha) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const parent = canvas.parentElement;
        canvas.width = parent.clientWidth * (window.devicePixelRatio || 1);
        canvas.height = parent.clientHeight * (window.devicePixelRatio || 1);
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        // Grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 4; i++) {
          const y = (h / 5) * i;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        for (let i = 1; i < 6; i++) {
          const x = (w / 6) * i;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }

        // Draw the line
        const step = w / (history.length - 1);
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2 * (window.devicePixelRatio || 1);
        ctx.lineJoin = 'round';
        history.forEach((val, i) => {
          const x = i * step;
          const y = h - (val / 100) * h;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Fill under
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, color.replace(')', `,${fillAlpha})`).replace('rgb', 'rgba'));
        grad.addColorStop(1, color.replace(')', ',0.01)').replace('rgb', 'rgba'));
        ctx.fillStyle = grad;
        ctx.fill();

        // Y-axis labels
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = `${10 * (window.devicePixelRatio || 1)}px monospace`;
        ctx.fillText('100%', 4, 14 * (window.devicePixelRatio || 1));
        ctx.fillText('0%', 4, h - 4);
      }

      // Simulate realistic-looking system usage with smooth drift
      let cpuBase = 25, memBase = 58, gpuBase = 15, diskBase = 8;

      function simulateMetrics() {
        // CPU: occasional spikes, generally 15-45%
        cpuBase += (Math.random() - 0.48) * 6;
        cpuBase = Math.max(5, Math.min(85, cpuBase));
        const cpuSpike = Math.random() > 0.92 ? Math.random() * 30 : 0;
        const cpu = Math.min(100, cpuBase + cpuSpike + (Math.random() - 0.5) * 5);

        // Memory: slow drift, 45-75%
        memBase += (Math.random() - 0.5) * 1.5;
        memBase = Math.max(35, Math.min(80, memBase));
        const mem = memBase + (Math.random() - 0.5) * 2;

        // GPU: low base with occasional activity
        gpuBase += (Math.random() - 0.5) * 5;
        gpuBase = Math.max(2, Math.min(60, gpuBase));
        const gpuSpike = Math.random() > 0.9 ? Math.random() * 25 : 0;
        const gpu = Math.min(100, gpuBase + gpuSpike);

        // Disk: bursty
        diskBase += (Math.random() - 0.5) * 8;
        diskBase = Math.max(0, Math.min(50, diskBase));
        const diskSpike = Math.random() > 0.85 ? Math.random() * 40 : 0;
        const disk = Math.min(100, diskBase + diskSpike);

        cpuHistory.push(cpu);
        memHistory.push(mem);
        gpuHistory.push(gpu);
        diskHistory.push(disk);
        if (cpuHistory.length > 60) cpuHistory.shift();
        if (memHistory.length > 60) memHistory.shift();
        if (gpuHistory.length > 60) gpuHistory.shift();
        if (diskHistory.length > 60) diskHistory.shift();

        return { cpu, mem, gpu, disk };
      }

      function renderPerformance() {
        const m = simulateMetrics();

        // Update values
        const cpuValEl = document.getElementById(`tm-cpu-val-${winId}`);
        const memValEl = document.getElementById(`tm-mem-val-${winId}`);
        const gpuValEl = document.getElementById(`tm-gpu-val-${winId}`);
        const diskValEl = document.getElementById(`tm-disk-val-${winId}`);

        if (cpuValEl) cpuValEl.textContent = m.cpu.toFixed(0) + '%';
        if (memValEl) memValEl.textContent = m.mem.toFixed(0) + '%';
        if (gpuValEl) gpuValEl.textContent = m.gpu.toFixed(0) + '%';
        if (diskValEl) diskValEl.textContent = m.disk.toFixed(0) + '%';

        // Detailed stats
        const cpuSpeedEl = document.getElementById(`tm-cpu-speed-${winId}`);
        if (cpuSpeedEl) cpuSpeedEl.textContent = (3.2 + Math.random() * 0.6).toFixed(2) + ' GHz';

        const memUsedGB = (m.mem / 100 * 16).toFixed(1);
        const memFreeGB = (16 - memUsedGB).toFixed(1);
        const memUsedEl = document.getElementById(`tm-mem-used-${winId}`);
        const memFreeEl = document.getElementById(`tm-mem-free-${winId}`);
        if (memUsedEl) memUsedEl.textContent = memUsedGB + ' GB';
        if (memFreeEl) memFreeEl.textContent = memFreeGB + ' GB';

        const gpuVramEl = document.getElementById(`tm-gpu-vram-${winId}`);
        const gpuTempEl = document.getElementById(`tm-gpu-temp-${winId}`);
        if (gpuVramEl) gpuVramEl.textContent = (m.gpu / 100 * 12).toFixed(1) + ' / 12 GB';
        if (gpuTempEl) gpuTempEl.textContent = Math.floor(45 + m.gpu * 0.4) + '\u00B0C';

        const diskReadEl = document.getElementById(`tm-disk-read-${winId}`);
        const diskWriteEl = document.getElementById(`tm-disk-write-${winId}`);
        const netValEl = document.getElementById(`tm-net-val-${winId}`);
        if (diskReadEl) diskReadEl.textContent = (m.disk * 5.2).toFixed(0) + ' MB/s';
        if (diskWriteEl) diskWriteEl.textContent = (m.disk * 2.1).toFixed(0) + ' MB/s';
        if (netValEl) netValEl.textContent = (Math.random() * 120 + 10).toFixed(0) + ' Kbps';

        // Draw charts
        drawChart(`tm-cpu-cv-${winId}`, cpuHistory, 'rgb(0, 212, 255)', 0.18);
        drawChart(`tm-mem-cv-${winId}`, memHistory, 'rgb(0, 255, 136)', 0.15);
        drawChart(`tm-gpu-cv-${winId}`, gpuHistory, 'rgb(255, 107, 107)', 0.15);
        drawChart(`tm-disk-cv-${winId}`, diskHistory, 'rgb(245, 194, 231)', 0.12);
      }

      // ── Render: App History Tab ──
      function renderHistory() {
        const entries = Object.entries(appHistory);
        if (entries.length === 0) {
          historyBody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-tertiary);padding:20px;">No app history yet. Open some apps first.</td></tr>';
          return;
        }
        historyBody.innerHTML = entries.map(([appId, h]) => {
          const cpuMin = Math.floor(h.cpuTime);
          const cpuSec = Math.floor((h.cpuTime - cpuMin) * 60);
          const ago = Math.floor((Date.now() - h.lastOpened) / 1000);
          let agoStr;
          if (ago < 5) agoStr = 'Just now';
          else if (ago < 60) agoStr = ago + 's ago';
          else if (ago < 3600) agoStr = Math.floor(ago / 60) + 'm ago';
          else agoStr = Math.floor(ago / 3600) + 'h ago';
          return `<tr>
            <td style="color:var(--text-primary)">${h.name}</td>
            <td>${cpuMin}:${String(cpuSec).padStart(2, '0')}</td>
            <td>${h.network.toFixed(1)} MB</td>
            <td>${agoStr}</td>
          </tr>`;
        }).join('');
      }

      // ── Render: Startup Tab ──
      function renderStartup() {
        startupList.innerHTML = startupApps.map((app, i) => {
          const impactClass = app.impact.toLowerCase();
          return `<div class="tm-startup-row">
            <div class="tm-startup-info">
              <div class="tm-startup-name">${app.name}</div>
              <div class="tm-startup-pub">${app.publisher}</div>
            </div>
            <div class="tm-startup-impact ${impactClass}">${app.impact}</div>
            <div class="tm-toggle ${app.enabled ? 'on' : ''}" data-idx="${i}"></div>
          </div>`;
        }).join('');

        startupList.querySelectorAll('.tm-toggle').forEach(toggle => {
          toggle.addEventListener('click', () => {
            const idx = parseInt(toggle.dataset.idx);
            startupApps[idx].enabled = !startupApps[idx].enabled;
            toggle.classList.toggle('on');
          });
        });
      }

      // ── Render: Details Tab ──
      function renderDetails() {
        const procs = sortProcesses(getAllProcesses());

        const cols = [
          { key: 'pid', label: 'PID', width: '7%' },
          { key: 'name', label: 'Image Name', width: '22%' },
          { key: 'status', label: 'Status', width: '10%' },
          { key: 'cpu', label: 'CPU', width: '9%' },
          { key: 'mem', label: 'Memory', width: '11%' },
          { key: 'threads', label: 'Threads', width: '9%' },
          { key: 'handles', label: 'Handles', width: '10%' },
          { key: 'priority', label: 'Priority', width: '10%' },
          { key: 'disk', label: 'Disk I/O', width: '12%' },
        ];

        detailHead.innerHTML = '<tr>' + cols.map(c => {
          const sorted = sortCol === c.key;
          const dir = sorted ? (sortAsc ? 'asc' : 'desc') : '';
          return `<th style="width:${c.width}" class="${sorted ? 'sorted ' + dir : ''}" data-col="${c.key}">${c.label}</th>`;
        }).join('') + '</tr>';

        detailBody.innerHTML = procs.map(p => {
          const sel = p.pid === selectedPid ? 'selected' : '';
          return `<tr class="${sel}" data-pid="${p.pid}">
            <td>${p.pid}</td>
            <td>${p.name}</td>
            <td>${p.status}</td>
            <td class="${cpuColorClass(p.cpu)}">${p.cpu}%</td>
            <td>${p.mem} MB</td>
            <td>${p.threads}</td>
            <td>${p.handles}</td>
            <td>${p.priority}</td>
            <td>${p.disk} MB/s</td>
          </tr>`;
        }).join('');

        detailHead.querySelectorAll('th').forEach(th => {
          th.addEventListener('click', () => {
            setSort(th.dataset.col);
            renderDetails();
          });
        });

        detailBody.querySelectorAll('tr').forEach(tr => {
          tr.addEventListener('click', () => {
            selectedPid = parseInt(tr.dataset.pid);
            endTaskBtn.disabled = false;
            detailBody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
            tr.classList.add('selected');
          });
        });
      }

      // ── Master update ──
      function updateAll() {
        switch (activeTab) {
          case 'processes': renderProcesses(); break;
          case 'performance': renderPerformance(); break;
          case 'history': renderHistory(); break;
          case 'startup': renderStartup(); break;
          case 'details': renderDetails(); break;
        }
      }

      // Initial render
      updateAll();

      // Update interval: 1.5s
      const interval = setInterval(updateAll, 1500);

      this.instances[winId] = { interval };
    },

    destroy(winId) {
      const inst = this.instances[winId];
      if (inst) {
        if (inst.interval) clearInterval(inst.interval);
        delete this.instances[winId];
      }
      const style = document.getElementById(`tm-style-${winId}`);
      if (style) style.remove();
    }
  };
})();
