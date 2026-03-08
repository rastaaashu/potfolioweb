// Notification System
const NotificationSystem = {
  container: null,
  history: [],

  init() {
    this.container = document.getElementById('notification-container');
  },

  show(title, message, type = 'info') {
    const icons = {
      success: '\u2705',
      error: '\u274C',
      info: '\u2139\uFE0F',
      warning: '\u26A0\uFE0F'
    };

    const notif = document.createElement('div');
    notif.className = `notification ${type} entering`;
    notif.innerHTML = `
      <div class="notification-icon">${icons[type] || icons.info}</div>
      <div class="notification-body">
        <div class="notification-title">${title}</div>
        <div class="notification-message">${message}</div>
      </div>
    `;

    this.container.appendChild(notif);
    this.history.push({ title, message, type, time: Date.now() });
    SoundSystem.playNotification();

    notif.addEventListener('click', () => this._dismiss(notif));

    setTimeout(() => {
      notif.classList.remove('entering');
    }, 300);

    setTimeout(() => {
      this._dismiss(notif);
    }, 4000);
  },

  _dismiss(notif) {
    if (notif.classList.contains('exiting')) return;
    notif.classList.add('exiting');
    setTimeout(() => {
      if (notif.parentNode) notif.parentNode.removeChild(notif);
    }, 300);
  },

  success(title, msg) { this.show(title, msg, 'success'); },
  error(title, msg) { this.show(title, msg, 'error'); },
  info(title, msg) { this.show(title, msg, 'info'); },
  warning(title, msg) { this.show(title, msg, 'warning'); }
};
