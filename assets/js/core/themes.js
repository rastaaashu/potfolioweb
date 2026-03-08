// Theme System
const ThemeSystem = {
  themes: ['dark', 'matrix', 'rasta', 'light', 'cyberpunk'],
  current: 'dark',

  init() {
    const saved = localStorage.getItem('rastaman-theme');
    if (saved && this.themes.includes(saved)) {
      this.current = saved;
    }
    this.apply(this.current);
  },

  apply(theme) {
    this.current = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('rastaman-theme', theme);

    // Update wallpaper based on theme
    const wp = document.getElementById('wallpaper');
    if (wp) {
      const gradients = {
        dark: 'linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 30%, #0a1a2e 60%, #0a0a1a 100%)',
        matrix: 'linear-gradient(135deg, #000000 0%, #001a00 50%, #000000 100%)',
        rasta: 'linear-gradient(135deg, #0a0a0a 0%, #1a0a00 30%, #0a1a00 60%, #0a0a0a 100%)',
        light: 'linear-gradient(135deg, #e8ecf1 0%, #d0d8e8 30%, #e0e8f0 60%, #e8ecf1 100%)',
        cyberpunk: 'linear-gradient(135deg, #0d0015 0%, #1a0030 30%, #200040 60%, #0d0015 100%)'
      };
      wp.style.background = gradients[theme] || gradients.dark;
      wp.style.backgroundSize = '400% 400%';
    }
  },

  cycle() {
    const idx = this.themes.indexOf(this.current);
    const next = this.themes[(idx + 1) % this.themes.length];
    this.apply(next);
    NotificationSystem.info('Theme Changed', `Switched to ${next} theme`);
  },

  getTheme() {
    return this.current;
  }
};
