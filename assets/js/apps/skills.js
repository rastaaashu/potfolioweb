// Skills App - Skills visualizer with progress bars and radar chart
(function () {
  window.AppRegistry = window.AppRegistry || {};

  window.AppRegistry['skills'] = {
    instances: {},

    init(bodyEl, winId) {
      const data = (typeof SKILLS_DATA !== 'undefined') ? SKILLS_DATA : { categories: [], radarData: { labels: [], values: [] } };

      bodyEl.innerHTML = `
        <div class="skills-app">
          <div class="chart-container">
            <canvas id="radar-chart-${winId}" width="300" height="300"></canvas>
          </div>
          <div class="skills-categories">
            ${data.categories.map(cat => `
              <div class="skill-category">
                <h3>${cat.name}</h3>
                ${cat.skills.map(skill => `
                  <div class="skill-item">
                    <div class="skill-header">
                      <span class="skill-name">${skill.name}</span>
                      <span class="skill-percent">${skill.level}%</span>
                    </div>
                    <div class="skill-bar">
                      <div class="skill-bar-fill" data-level="${skill.level}" style="width: 0%;"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            `).join('')}
          </div>
        </div>
      `;

      // Animate progress bars
      const fills = bodyEl.querySelectorAll('.skill-bar-fill');
      requestAnimationFrame(() => {
        setTimeout(() => {
          fills.forEach(fill => {
            const level = fill.dataset.level;
            fill.style.transition = 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
            fill.style.width = level + '%';
          });
        }, 100);
      });

      // Radar chart with Chart.js
      this._initRadarChart(winId, data.radarData);

      this.instances[winId] = {};
    },

    _initRadarChart(winId, radarData) {
      const canvas = document.getElementById(`radar-chart-${winId}`);
      if (!canvas) return;

      if (typeof Chart === 'undefined') {
        // Chart.js not loaded, draw a simple fallback
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(cx, cy) - 40;
        const labels = radarData.labels || [];
        const values = radarData.values || [];
        const n = labels.length;
        if (n === 0) return;

        ctx.clearRect(0, 0, w, h);

        // Draw grid circles
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        for (let ring = 1; ring <= 5; ring++) {
          ctx.beginPath();
          ctx.arc(cx, cy, (r * ring) / 5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Draw axes and labels
        const angles = labels.map((_, i) => (Math.PI * 2 * i) / n - Math.PI / 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';

        angles.forEach((a, i) => {
          const ex = cx + Math.cos(a) * r;
          const ey = cy + Math.sin(a) * r;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          const lx = cx + Math.cos(a) * (r + 20);
          const ly = cy + Math.sin(a) * (r + 20);
          ctx.fillText(labels[i], lx, ly + 4);
        });

        // Draw data polygon
        ctx.beginPath();
        angles.forEach((a, i) => {
          const v = (values[i] || 0) / 100;
          const px = cx + Math.cos(a) * r * v;
          const py = cy + Math.sin(a) * r * v;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 212, 255, 0.2)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw data points
        ctx.fillStyle = 'rgba(0, 212, 255, 1)';
        angles.forEach((a, i) => {
          const v = (values[i] || 0) / 100;
          const px = cx + Math.cos(a) * r * v;
          const py = cy + Math.sin(a) * r * v;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        return;
      }

      // Chart.js available
      new Chart(canvas.getContext('2d'), {
        type: 'radar',
        data: {
          labels: radarData.labels,
          datasets: [{
            label: 'Skill Level',
            data: radarData.values,
            backgroundColor: 'rgba(0, 212, 255, 0.2)',
            borderColor: 'rgba(0, 212, 255, 0.8)',
            borderWidth: 2,
            pointBackgroundColor: 'rgba(0, 212, 255, 1)',
            pointRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          scales: {
            r: {
              beginAtZero: true,
              max: 100,
              ticks: { display: false },
              grid: { color: 'rgba(255,255,255,0.1)' },
              angleLines: { color: 'rgba(255,255,255,0.1)' },
              pointLabels: { color: 'rgba(255,255,255,0.7)', font: { size: 12 } }
            }
          },
          plugins: {
            legend: { display: false }
          }
        }
      });
    },

    destroy(winId) {
      delete this.instances[winId];
    }
  };
})();
