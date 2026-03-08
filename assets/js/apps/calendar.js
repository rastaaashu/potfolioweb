// Calendar App
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry['calendar'] = {

  init(bodyEl, winId) {
    const now = new Date();
    const state = { year: now.getFullYear(), month: now.getMonth() };

    // Pre-populate events in localStorage if not present
    const STORAGE_KEY = 'rastaman-calendar-events';
    if (!localStorage.getItem(STORAGE_KEY)) {
      const today = new Date();
      const makeDate = (daysOffset) => {
        const d = new Date(today);
        d.setDate(d.getDate() + daysOffset);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const defaultEvents = {};
      defaultEvents[makeDate(7)] = [{ title: 'Portfolio Launch' }];
      defaultEvents[makeDate(14)] = [{ title: 'Code Review' }];
      defaultEvents[makeDate(3)] = [{ title: 'Sprint Planning' }];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultEvents));
    }

    this._injectStyles();

    bodyEl.innerHTML = `<div class="calendar-app" id="cal-app-${winId}"></div>`;
    this._render(winId, state);
  },

  _getEvents() {
    try {
      return JSON.parse(localStorage.getItem('rastaman-calendar-events') || '{}');
    } catch { return {}; }
  },

  _injectStyles() {
    if (document.getElementById('calendar-styles')) return;
    const style = document.createElement('style');
    style.id = 'calendar-styles';
    style.textContent = `
      .calendar-app {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: #1a1a2e;
        color: #e0e0e0;
        font-family: 'Segoe UI', sans-serif;
        padding: 12px;
        box-sizing: border-box;
        overflow: auto;
      }
      .calendar-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
      }
      .calendar-header h2 {
        margin: 0;
        font-size: 18px;
        color: #00e676;
        text-shadow: 0 0 6px rgba(0,230,118,0.3);
      }
      .calendar-nav {
        display: flex;
        gap: 6px;
      }
      .cal-nav-btn {
        background: rgba(0,230,118,0.15);
        border: 1px solid rgba(0,230,118,0.3);
        color: #00e676;
        padding: 4px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        transition: background 0.2s;
      }
      .cal-nav-btn:hover {
        background: rgba(0,230,118,0.3);
      }
      .calendar-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
        flex: 1;
      }
      .cal-day-header {
        text-align: center;
        font-weight: 600;
        font-size: 12px;
        color: #00e676;
        padding: 6px 0;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      .cal-day {
        background: rgba(255,255,255,0.04);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 4px;
        padding: 4px 6px;
        min-height: 48px;
        font-size: 13px;
        cursor: pointer;
        transition: background 0.2s, border-color 0.2s;
        position: relative;
      }
      .cal-day:hover {
        background: rgba(0,230,118,0.08);
        border-color: rgba(0,230,118,0.2);
      }
      .cal-day.today {
        background: rgba(0,230,118,0.15);
        border-color: #00e676;
        color: #fff;
        font-weight: bold;
      }
      .cal-day.other-month {
        color: #555;
        background: transparent;
      }
      .cal-day.has-event::after {
        content: '';
        position: absolute;
        bottom: 4px;
        left: 50%;
        transform: translateX(-50%);
        width: 6px;
        height: 6px;
        background: #ff6b6b;
        border-radius: 50%;
        box-shadow: 0 0 4px #ff6b6b;
      }
      .cal-event-popup {
        position: fixed;
        background: #16213e;
        border: 1px solid #00e676;
        border-radius: 6px;
        padding: 10px 14px;
        color: #e0e0e0;
        font-size: 13px;
        z-index: 9999;
        box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        max-width: 220px;
      }
      .cal-event-popup h4 {
        margin: 0 0 6px 0;
        color: #00e676;
        font-size: 13px;
      }
      .cal-event-popup ul {
        margin: 0; padding: 0 0 0 16px;
        font-size: 12px;
      }
      .cal-event-popup li { margin: 2px 0; }
    `;
    document.head.appendChild(style);
  },

  _render(winId, state) {
    const container = document.getElementById(`cal-app-${winId}`);
    if (!container) return;

    const events = this._getEvents();
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const year = state.year;
    const month = state.month;
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    let html = `
      <div class="calendar-header">
        <div class="calendar-nav">
          <button class="cal-nav-btn" id="cal-prev-${winId}">&laquo; Prev</button>
        </div>
        <h2>${monthNames[month]} ${year}</h2>
        <div class="calendar-nav">
          <button class="cal-nav-btn" id="cal-today-${winId}">Today</button>
          <button class="cal-nav-btn" id="cal-next-${winId}">Next &raquo;</button>
        </div>
      </div>
      <div class="calendar-grid">
    `;

    // Day headers
    dayNames.forEach(d => { html += `<div class="cal-day-header">${d}</div>`; });

    // Previous month trailing days
    for (let i = firstDay - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      html += `<div class="cal-day other-month">${day}</div>`;
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isToday = dateStr === todayStr;
      const hasEvent = events[dateStr] && events[dateStr].length > 0;
      const classes = ['cal-day'];
      if (isToday) classes.push('today');
      if (hasEvent) classes.push('has-event');
      html += `<div class="${classes.join(' ')}" data-date="${dateStr}">${d}</div>`;
    }

    // Next month leading days
    const totalCells = firstDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let d = 1; d <= remaining; d++) {
      html += `<div class="cal-day other-month">${d}</div>`;
    }

    html += '</div>';
    container.innerHTML = html;

    // Navigation handlers
    const prevBtn = document.getElementById(`cal-prev-${winId}`);
    const nextBtn = document.getElementById(`cal-next-${winId}`);
    const todayBtn = document.getElementById(`cal-today-${winId}`);

    if (prevBtn) prevBtn.onclick = () => {
      state.month--;
      if (state.month < 0) { state.month = 11; state.year--; }
      this._render(winId, state);
    };
    if (nextBtn) nextBtn.onclick = () => {
      state.month++;
      if (state.month > 11) { state.month = 0; state.year++; }
      this._render(winId, state);
    };
    if (todayBtn) todayBtn.onclick = () => {
      const now = new Date();
      state.year = now.getFullYear();
      state.month = now.getMonth();
      this._render(winId, state);
    };

    // Day click to show events
    container.querySelectorAll('.cal-day[data-date]').forEach(dayEl => {
      dayEl.addEventListener('click', (e) => {
        // Remove any existing popup
        document.querySelectorAll('.cal-event-popup').forEach(p => p.remove());

        const dateStr = dayEl.dataset.date;
        const dayEvents = events[dateStr] || [];
        const parts = dateStr.split('-');
        const displayDate = `${monthNames[parseInt(parts[1], 10) - 1]} ${parseInt(parts[2], 10)}, ${parts[0]}`;

        const popup = document.createElement('div');
        popup.className = 'cal-event-popup';

        if (dayEvents.length > 0) {
          popup.innerHTML = `<h4>${displayDate}</h4><ul>${dayEvents.map(ev => `<li>${ev.title}</li>`).join('')}</ul>`;
        } else {
          popup.innerHTML = `<h4>${displayDate}</h4><p style="margin:0;font-size:12px;color:#888;">No events</p>`;
        }

        document.body.appendChild(popup);

        // Position near the clicked element
        const rect = dayEl.getBoundingClientRect();
        popup.style.top = `${rect.bottom + 4}px`;
        popup.style.left = `${rect.left}px`;

        // Adjust if off-screen
        const pRect = popup.getBoundingClientRect();
        if (pRect.right > window.innerWidth) popup.style.left = `${window.innerWidth - pRect.width - 8}px`;
        if (pRect.bottom > window.innerHeight) popup.style.top = `${rect.top - pRect.height - 4}px`;

        // Close on click outside
        const close = (ev) => {
          if (!popup.contains(ev.target)) {
            popup.remove();
            document.removeEventListener('mousedown', close);
          }
        };
        setTimeout(() => document.addEventListener('mousedown', close), 0);
      });
    });
  },

  destroy(winId) {
    document.querySelectorAll('.cal-event-popup').forEach(p => p.remove());
  }
};
