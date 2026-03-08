// Portfolio App - Main portfolio viewer for RastamanOS
(function () {
  const instances = {};

  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['portfolio'] = {
    init(bodyEl, winId) {
      const state = { intervals: [], observers: [], charts: [] };
      instances[winId] = state;

      bodyEl.innerHTML = _buildHTML();
      bodyEl.querySelector('.portfolio-app').dataset.winId = winId;

      _initTypingEffect(bodyEl, state);
      _initRoleTags(bodyEl, state);
      _initCounters(bodyEl);
      _initSkillBars(bodyEl, state);
      _initRadarChart(bodyEl, state);
    },

    destroy(winId) {
      const state = instances[winId];
      if (!state) return;
      state.intervals.forEach(id => clearInterval(id));
      state.observers.forEach(obs => obs.disconnect());
      state.charts.forEach(chart => {
        try { chart.destroy(); } catch (_) { /* ignore */ }
      });
      delete instances[winId];
    }
  };

  /* ── HTML Builder ── */

  function _buildHTML() {
    return `
      <div class="portfolio-app">
        ${_heroSection()}
        ${_statsSection()}
        ${_skillsSection()}
        ${_radarSection()}
        ${_projectsSection()}
        ${_experienceSection()}
        ${_contactSection()}
      </div>
    `;
  }

  function _heroSection() {
    const roles = ABOUT_DATA.roles || [];
    const roleTags = roles.map((r, i) =>
      `<span class="role-tag${i === 0 ? ' active' : ''}">${r}</span>`
    ).join('');

    return `
      <section class="portfolio-hero">
        <h1 class="typing-text" data-fulltext="${ABOUT_DATA.name}"></h1>
        <p class="hero-title">${ABOUT_DATA.title}</p>
        <div class="role-tags">${roleTags}</div>
        <p class="hero-bio">${ABOUT_DATA.bio}</p>
        ${ABOUT_DATA.resumeUrl && ABOUT_DATA.resumeUrl !== '#'
          ? `<a href="${ABOUT_DATA.resumeUrl}" target="_blank" class="btn-primary">Download CV</a>`
          : `<button class="btn-primary" onclick="Kernel.openApp('terminal')">Open Terminal</button>`
        }
      </section>
    `;
  }

  function _statsSection() {
    const stats = ABOUT_DATA.stats;
    return `
      <section class="portfolio-stats">
        <div class="stat-item">
          <span class="stat-number" data-target="${stats.yearsExperience}">0</span>
          <span class="stat-label">Years Experience</span>
        </div>
        <div class="stat-item">
          <span class="stat-number" data-target="${stats.projectsBuilt}">0</span>
          <span class="stat-label">Projects Built</span>
        </div>
        <div class="stat-item">
          <span class="stat-number" data-target="${stats.techMastered}">0</span>
          <span class="stat-label">Tech Mastered</span>
        </div>
      </section>
    `;
  }

  function _skillsSection() {
    const categories = SKILLS_DATA.categories.map(cat => {
      const skills = cat.skills.map(s => `
        <div class="skill-item">
          <div class="skill-name">${s.name}</div>
          <div class="skill-bar">
            <div class="skill-bar-fill" data-level="${s.level}" style="width: 0%"></div>
          </div>
          <span class="skill-percent">${s.level}%</span>
        </div>
      `).join('');

      return `
        <div class="skill-category">
          <h3>${cat.name}</h3>
          ${skills}
        </div>
      `;
    }).join('');

    return `
      <section class="portfolio-section">
        <h2>Skills</h2>
        ${categories}
      </section>
    `;
  }

  function _radarSection() {
    return `
      <section class="portfolio-section">
        <h2>Skill Overview</h2>
        <div class="chart-container">
          <canvas id="portfolio-radar-chart"></canvas>
        </div>
      </section>
    `;
  }

  function _projectsSection() {
    const cards = PROJECTS_DATA.map(p => {
      const tags = p.tags.map(t => `<span class="project-tag">${t}</span>`).join('');
      const links = [];
      if (p.liveUrl && p.liveUrl !== '#') {
        links.push(`<a href="${p.liveUrl}" target="_blank" class="project-link">Live</a>`);
      }
      if (p.githubUrl && p.githubUrl !== '#') {
        links.push(`<a href="${p.githubUrl}" target="_blank" class="project-link">GitHub</a>`);
      }

      return `
        <div class="project-card">
          <div class="project-thumbnail" style="background-image: url('${p.thumbnail}')">
            <div class="project-overlay">${p.category}</div>
          </div>
          <div class="project-info">
            <h3>${p.name}</h3>
            <p>${p.description}</p>
            <div class="project-tags">${tags}</div>
            ${links.length > 0 ? `<div class="project-links">${links.join('')}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');

    return `
      <section class="portfolio-section">
        <h2>Projects</h2>
        <div class="project-grid">${cards}</div>
      </section>
    `;
  }

  function _experienceSection() {
    const items = EXPERIENCE_DATA.map(exp => {
      const achievements = exp.achievements.map(a => `<li>${a}</li>`).join('');
      return `
        <div class="timeline-item">
          <div class="timeline-company">${exp.company}</div>
          <div class="timeline-role">${exp.role}</div>
          <div class="timeline-dates">${exp.dates}</div>
          <ul class="timeline-achievements">${achievements}</ul>
        </div>
      `;
    }).join('');

    return `
      <section class="portfolio-section">
        <h2>Experience</h2>
        <div class="timeline">${items}</div>
      </section>
    `;
  }

  function _contactSection() {
    const entries = [
      { icon: '\u2709', label: 'Email', value: CONTACT_DATA.email, href: `mailto:${CONTACT_DATA.email}` },
      { icon: '\u2708', label: 'Telegram', value: 'Telegram', href: CONTACT_DATA.telegram },
      { icon: '\uD83D\uDCBB', label: 'GitHub', value: 'GitHub', href: CONTACT_DATA.github },
      { icon: '\uD83D\uDD17', label: 'LinkedIn', value: 'LinkedIn', href: CONTACT_DATA.linkedin },
      { icon: '\uD83D\uDCAC', label: 'Twitter', value: 'Twitter', href: CONTACT_DATA.twitter }
    ];
    if (CONTACT_DATA.website) {
      entries.push({ icon: '\uD83C\uDF10', label: 'Website', value: 'Website', href: CONTACT_DATA.website });
    }

    const items = entries.map(c => `
      <a href="${c.href}" target="_blank" class="contact-item">
        <span class="contact-icon">${c.icon}</span>
        <span class="contact-label">${c.label}</span>
        <span class="contact-value">${c.value}</span>
      </a>
    `).join('');

    return `
      <section class="portfolio-section">
        <h2>Contact</h2>
        <div class="contact-grid">${items}</div>
      </section>
    `;
  }

  /* ── Animations & Interactivity ── */

  function _initTypingEffect(bodyEl, state) {
    const el = bodyEl.querySelector('.typing-text');
    if (!el) return;
    const fullText = el.dataset.fulltext;
    let i = 0;
    const interval = setInterval(() => {
      if (i <= fullText.length) {
        el.textContent = fullText.slice(0, i) + (i < fullText.length ? '|' : '');
        i++;
      } else {
        el.textContent = fullText;
        clearInterval(interval);
        // Blink cursor a few times then stop
        let blinks = 0;
        const blinkInterval = setInterval(() => {
          el.textContent = blinks % 2 === 0 ? fullText + '|' : fullText;
          blinks++;
          if (blinks > 6) {
            el.textContent = fullText;
            clearInterval(blinkInterval);
          }
        }, 500);
        state.intervals.push(blinkInterval);
      }
    }, 100);
    state.intervals.push(interval);
  }

  function _initRoleTags(bodyEl, state) {
    const tags = bodyEl.querySelectorAll('.role-tag');
    if (tags.length === 0) return;
    let activeIndex = 0;
    const interval = setInterval(() => {
      tags[activeIndex].classList.remove('active');
      activeIndex = (activeIndex + 1) % tags.length;
      tags[activeIndex].classList.add('active');
    }, 2000);
    state.intervals.push(interval);
  }

  function _initCounters(bodyEl) {
    const counters = bodyEl.querySelectorAll('.stat-number[data-target]');
    counters.forEach(el => {
      const target = parseInt(el.dataset.target, 10);
      const duration = 1500;
      const step = Math.max(1, Math.floor(target / (duration / 30)));
      let current = 0;
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        el.textContent = current;
      }, 30);
    });
  }

  function _initSkillBars(bodyEl, state) {
    const bars = bodyEl.querySelectorAll('.skill-bar-fill');
    if (bars.length === 0) return;

    // Use IntersectionObserver if available, otherwise fall back to setTimeout
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const bar = entry.target;
            const level = bar.dataset.level;
            requestAnimationFrame(() => {
              bar.style.transition = 'width 1s ease-out';
              bar.style.width = level + '%';
            });
            observer.unobserve(bar);
          }
        });
      }, { threshold: 0.1 });

      bars.forEach(bar => observer.observe(bar));
      state.observers.push(observer);
    } else {
      setTimeout(() => {
        bars.forEach(bar => {
          bar.style.transition = 'width 1s ease-out';
          bar.style.width = bar.dataset.level + '%';
        });
      }, 300);
    }
  }

  function _initRadarChart(bodyEl, state) {
    const canvas = bodyEl.querySelector('#portfolio-radar-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    // Slight delay to ensure the canvas is visible and sized
    setTimeout(() => {
      const radar = SKILLS_DATA.radarData;
      const chart = new Chart(canvas, {
        type: 'radar',
        data: {
          labels: radar.labels,
          datasets: [{
            label: 'Skill Level',
            data: radar.values,
            backgroundColor: 'rgba(0, 212, 255, 0.15)',
            borderColor: 'rgba(0, 212, 255, 0.8)',
            borderWidth: 2,
            pointBackgroundColor: '#00d4ff',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 1,
            pointRadius: 5,
            pointHoverRadius: 7
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          scales: {
            r: {
              beginAtZero: true,
              max: 100,
              ticks: {
                stepSize: 20,
                color: '#888',
                backdropColor: 'transparent'
              },
              grid: {
                color: 'rgba(255,255,255,0.1)'
              },
              angleLines: {
                color: 'rgba(255,255,255,0.1)'
              },
              pointLabels: {
                color: '#ccc',
                font: { size: 12 }
              }
            }
          },
          plugins: {
            legend: {
              display: false
            }
          }
        }
      });
      state.charts.push(chart);
    }, 200);
  }
})();
