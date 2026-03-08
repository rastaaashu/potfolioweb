// Context Menu System
const ContextMenu = {
  el: null,

  init() {
    this.el = document.getElementById('context-menu');

    document.addEventListener('contextmenu', (e) => {
      // Only show on desktop area
      const target = e.target;
      if (target.closest('#desktop-icons') || target.id === 'wallpaper' ||
          target.id === 'desktop-particles' || target.id === 'desktop') {
        e.preventDefault();
        this.show(e.clientX, e.clientY);
      }
    });

    document.addEventListener('click', () => this.hide());

    this.el.querySelectorAll('.context-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        this.handleAction(action);
        this.hide();
      });
    });
  },

  show(x, y) {
    this.el.classList.remove('hidden');
    // Keep within viewport
    const rect = this.el.getBoundingClientRect();
    if (x + 200 > window.innerWidth) x = window.innerWidth - 200;
    if (y + 200 > window.innerHeight) y = window.innerHeight - 200;
    this.el.style.left = x + 'px';
    this.el.style.top = y + 'px';
  },

  hide() {
    this.el.classList.add('hidden');
  },

  handleAction(action) {
    switch (action) {
      case 'new-file':
        Kernel.openApp('text-editor');
        break;
      case 'refresh':
        window.location.reload();
        break;
      case 'change-wallpaper':
        Kernel.openApp('settings');
        break;
      case 'theme':
        ThemeSystem.cycle();
        break;
      case 'about':
        NotificationSystem.info('RastamanOS v1.0',
          'Interactive Portfolio OS. Built with vanilla JS, Three.js, GSAP, and Tone.js.');
        break;
    }
  }
};
