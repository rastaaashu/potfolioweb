// System Monitor App - CPU, Memory, Processes
(function () {
  window.AppRegistry = window.AppRegistry || {};

  window.AppRegistry['system-monitor'] = {
    instances: {},

    init(bodyEl, winId) {
      const cpuHistory = new Array(20).fill(0);
      const startTime = Date.now();

      bodyEl.innerHTML = `
        <div class="monitor-app">
          <div class="monitor-grid">
            <div class="monitor-card">
              <div class="monitor-label">CPU Usage</div>
              <div class="monitor-value" id="mon-cpu-${winId}">0%</div>
            </div>
            <div class="monitor-card">
              <div class="monitor-label">Memory</div>
              <div class="monitor-value" id="mon-mem-${winId}">--</div>
            </div>
            <div class="monitor-card">
              <div class="monitor-label">Processes</div>
              <div class="monitor-value" id="mon-proc-${winId}">0</div>
            </div>
            <div class="monitor-card">
              <div class="monitor-label">Uptime</div>
              <div class="monitor-value" id="mon-uptime-${winId}">0s</div>
            </div>
          </div>
          <div class="monitor-chart">
            <canvas id="cpu-chart-${winId}" width="600" height="150"></canvas>
          </div>
          <div class="process-list">
            <div class="process-header">
              <span>PID</span>
              <span>Name</span>
              <span>CPU%</span>
              <span>Memory</span>
              <span></span>
            </div>
            <div class="process-rows" id="proc-rows-${winId}"></div>
          </div>
        </div>
      `;

      const cpuEl = document.getElementById(`mon-cpu-${winId}`);
      const memEl = document.getElementById(`mon-mem-${winId}`);
      const procEl = document.getElementById(`mon-proc-${winId}`);
      const uptimeEl = document.getElementById(`mon-uptime-${winId}`);
      const procRows = document.getElementById(`proc-rows-${winId}`);
      const canvas = document.getElementById(`cpu-chart-${winId}`);

      const fakeCpu = () => Math.floor(15 + Math.random() * 30);

      const formatUptime = (ms) => {
        const s = Math.floor(ms / 1000);
        const m = Math.floor(s / 60);
        const h = Math.floor(m / 60);
        if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
        if (m > 0) return `${m}m ${s % 60}s`;
        return `${s}s`;
      };

      const formatBytes = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
      };

      const drawCpuChart = () => {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        // Background grid
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let y = 0; y <= h; y += h / 4) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        // Draw line
        const step = w / (cpuHistory.length - 1);
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.9)';
        ctx.lineWidth = 2;
        cpuHistory.forEach((val, i) => {
          const x = i * step;
          const y = h - (val / 100) * h;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Fill under line
        ctx.lineTo((cpuHistory.length - 1) * step, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 212, 255, 0.1)';
        ctx.fill();

        // Labels
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '10px monospace';
        ctx.fillText('100%', 4, 12);
        ctx.fillText('50%', 4, h / 2 + 4);
        ctx.fillText('0%', 4, h - 4);
      };

      const update = () => {
        const cpu = fakeCpu();
        cpuHistory.push(cpu);
        if (cpuHistory.length > 20) cpuHistory.shift();

        // CPU
        if (cpuEl) cpuEl.textContent = cpu + '%';

        // Memory
        if (memEl) {
          if (performance.memory) {
            memEl.textContent = formatBytes(performance.memory.usedJSHeapSize) +
              ' / ' + formatBytes(performance.memory.jsHeapSizeLimit);
          } else {
            const fakeMem = Math.floor(120 + Math.random() * 80);
            memEl.textContent = fakeMem + ' MB / 512 MB';
          }
        }

        // Processes
        const apps = (typeof Kernel !== 'undefined') ? Kernel.getRunningApps() : [];
        if (procEl) procEl.textContent = apps.length;

        // Uptime
        if (uptimeEl) uptimeEl.textContent = formatUptime(Date.now() - startTime);

        // Process list
        if (procRows) {
          procRows.innerHTML = apps.map(app => {
            const appCpu = (Math.random() * 15).toFixed(1);
            const appMem = (Math.random() * 50 + 5).toFixed(1);
            return `
              <div class="process-row">
                <span>${app.pid}</span>
                <span>${app.name}</span>
                <span>${appCpu}%</span>
                <span>${appMem} MB</span>
                <span><button class="process-kill" data-pid="${app.pid}" title="Kill Process">&#10005;</button></span>
              </div>
            `;
          }).join('');

          // Kill buttons
          procRows.querySelectorAll('.process-kill').forEach(btn => {
            btn.addEventListener('click', () => {
              const pid = parseInt(btn.dataset.pid);
              if (typeof Kernel !== 'undefined') {
                Kernel.killProcess(pid);
              }
            });
          });
        }

        // Chart
        drawCpuChart();
      };

      // Initial update
      update();

      // Update interval
      const interval = setInterval(update, 2000);

      this.instances[winId] = { interval, cpuHistory };
    },

    destroy(winId) {
      const inst = this.instances[winId];
      if (inst) {
        if (inst.interval) clearInterval(inst.interval);
        delete this.instances[winId];
      }
    }
  };
})();
