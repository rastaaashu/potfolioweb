// Projects App - Project showcase browser
(function () {
  window.AppRegistry = window.AppRegistry || {};

  const CATEGORIES = ['All', 'Web Dev', 'Web3', 'ML/AI', 'Data'];

  window.AppRegistry['projects'] = {
    instances: {},

    init(bodyEl, winId) {
      const projects = (typeof PROJECTS_DATA !== 'undefined') ? PROJECTS_DATA : [];

      bodyEl.innerHTML = `
        <div class="projects-app">
          <div class="projects-toolbar">
            ${CATEGORIES.map(cat =>
              `<button class="filter-btn${cat === 'All' ? ' active' : ''}" data-filter="${cat}">${cat}</button>`
            ).join('')}
          </div>
          <div class="projects-body">
            <div class="project-grid"></div>
          </div>
        </div>
      `;

      const app = bodyEl.querySelector('.projects-app');
      const grid = app.querySelector('.project-grid');
      const filterBtns = app.querySelectorAll('.filter-btn');

      const renderProjects = (filter) => {
        const filtered = filter === 'All'
          ? projects
          : projects.filter(p => p.category === filter);

        grid.innerHTML = filtered.map(p => `
          <div class="project-card" data-id="${p.id}">
            <div class="project-thumbnail">
              <img src="${p.thumbnail}" alt="${p.name}" onerror="this.parentElement.innerHTML='<div style=\\'display:flex;align-items:center;justify-content:center;height:100%;font-size:2rem;opacity:0.3;\\'>&#128196;</div>'" />
            </div>
            <div class="project-info">
              <h3>${p.name}</h3>
              <p>${p.description}</p>
              <div class="project-tags">
                ${p.tags.map(t => `<span class="project-tag">${t}</span>`).join('')}
              </div>
              <div class="project-links">
                ${p.liveUrl && p.liveUrl !== '#' ? `<a class="project-link" href="${p.liveUrl}" target="_blank" rel="noopener">Live Demo</a>` : ''}
                ${p.githubUrl && p.githubUrl !== '#' ? `<a class="project-link" href="${p.githubUrl}" target="_blank" rel="noopener">GitHub</a>` : ''}
                ${((!p.liveUrl || p.liveUrl === '#') && (!p.githubUrl || p.githubUrl === '#')) ? '<span class="project-link" style="opacity:0.5;">Coming Soon</span>' : ''}
              </div>
            </div>
          </div>
        `).join('');

        if (filtered.length === 0) {
          grid.innerHTML = '<div style="padding:2rem;text-align:center;opacity:0.5;">No projects in this category yet.</div>';
        }
      };

      // Filter buttons
      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          filterBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          renderProjects(btn.dataset.filter);
        });
      });

      // Initial render
      renderProjects('All');

      this.instances[winId] = {};
    },

    destroy(winId) {
      delete this.instances[winId];
    }
  };
})();
