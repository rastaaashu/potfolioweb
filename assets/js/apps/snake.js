// Snake Game App
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry['snake'] = {
  _intervals: {},
  _animFrames: {},
  _listeners: {},

  init(bodyEl, winId) {
    const highScore = parseInt(localStorage.getItem('rastaman-snake-highscore') || '0', 10);

    bodyEl.innerHTML = `
      <div class="snake-app">
        <div class="snake-score">
          <span>Score: <strong id="snake-score-${winId}">0</strong></span>
          <span>High Score: <strong id="snake-high-${winId}">${highScore}</strong></span>
        </div>
        <canvas class="snake-canvas" id="snake-canvas-${winId}" width="400" height="400"></canvas>
        <div class="snake-instructions" id="snake-msg-${winId}">Press SPACE or tap to start</div>
      </div>
    `;

    this._injectStyles(winId);
    this._setupGame(bodyEl, winId);
  },

  _injectStyles(winId) {
    if (document.getElementById('snake-styles')) return;
    const style = document.createElement('style');
    style.id = 'snake-styles';
    style.textContent = `
      .snake-app {
        display: flex;
        flex-direction: column;
        align-items: center;
        background: #0a0a0a;
        height: 100%;
        padding: 8px;
        box-sizing: border-box;
        user-select: none;
      }
      .snake-score {
        display: flex;
        justify-content: space-between;
        width: 400px;
        max-width: 100%;
        color: #0f0;
        font-family: 'Courier New', monospace;
        font-size: 14px;
        margin-bottom: 6px;
        text-shadow: 0 0 6px #0f0;
      }
      .snake-canvas {
        border: 2px solid #0f0;
        box-shadow: 0 0 12px rgba(0,255,0,0.3), inset 0 0 12px rgba(0,255,0,0.05);
        max-width: 100%;
        border-radius: 4px;
      }
      .snake-instructions {
        color: #0f0;
        font-family: 'Courier New', monospace;
        font-size: 13px;
        margin-top: 8px;
        text-shadow: 0 0 6px #0f0;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  },

  _setupGame(bodyEl, winId) {
    const canvas = document.getElementById(`snake-canvas-${winId}`);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const CELL = 20;
    const COLS = canvas.width / CELL;
    const ROWS = canvas.height / CELL;

    const state = {
      snake: [{ x: 10, y: 10 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: null,
      score: 0,
      running: false,
      gameOver: false,
      speed: 120,
      highScore: parseInt(localStorage.getItem('rastaman-snake-highscore') || '0', 10)
    };

    const placeFood = () => {
      let pos;
      do {
        pos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
      } while (state.snake.some(s => s.x === pos.x && s.y === pos.y));
      state.food = pos;
    };

    const updateScore = () => {
      const scoreEl = document.getElementById(`snake-score-${winId}`);
      const highEl = document.getElementById(`snake-high-${winId}`);
      if (scoreEl) scoreEl.textContent = state.score;
      if (highEl) highEl.textContent = state.highScore;
    };

    const drawCell = (x, y, color, glow) => {
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 8;
      }
      ctx.fillStyle = color;
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
      ctx.shadowBlur = 0;
    };

    const draw = () => {
      // Background
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid lines (subtle)
      ctx.strokeStyle = 'rgba(0,255,0,0.04)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= COLS; i++) {
        ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, canvas.height); ctx.stroke();
      }
      for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(canvas.width, i * CELL); ctx.stroke();
      }

      // Food with pulsing glow
      if (state.food) {
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
        ctx.shadowColor = `rgba(255,50,50,${pulse})`;
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ff3333';
        ctx.beginPath();
        ctx.arc(state.food.x * CELL + CELL / 2, state.food.y * CELL + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Snake
      state.snake.forEach((seg, i) => {
        const brightness = Math.max(80, 255 - i * 6);
        const color = i === 0 ? '#00ff41' : `rgb(0,${brightness},0)`;
        const glow = i === 0 ? '#00ff41' : 'rgba(0,255,0,0.3)';
        drawCell(seg.x, seg.y, color, glow);
      });

      // Game over overlay
      if (state.gameOver) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.shadowColor = '#ff0000';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ff3333';
        ctx.font = 'bold 28px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 15);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0f0';
        ctx.font = '16px Courier New';
        ctx.fillText(`Score: ${state.score}`, canvas.width / 2, canvas.height / 2 + 15);
        ctx.fillText('Press SPACE to restart', canvas.width / 2, canvas.height / 2 + 40);
      }
    };

    const tick = () => {
      if (!state.running || state.gameOver) return;

      state.dir = { ...state.nextDir };
      const head = { x: state.snake[0].x + state.dir.x, y: state.snake[0].y + state.dir.y };

      // Wall collision
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
        state.gameOver = true;
        state.running = false;
        const msgEl = document.getElementById(`snake-msg-${winId}`);
        if (msgEl) msgEl.textContent = 'Game Over! Press SPACE to restart';
        return;
      }

      // Self collision
      if (state.snake.some(s => s.x === head.x && s.y === head.y)) {
        state.gameOver = true;
        state.running = false;
        const msgEl = document.getElementById(`snake-msg-${winId}`);
        if (msgEl) msgEl.textContent = 'Game Over! Press SPACE to restart';
        return;
      }

      state.snake.unshift(head);

      // Food collision
      if (state.food && head.x === state.food.x && head.y === state.food.y) {
        state.score += 10;
        if (state.score > state.highScore) {
          state.highScore = state.score;
          localStorage.setItem('rastaman-snake-highscore', String(state.highScore));
        }
        updateScore();
        placeFood();

        // Increase speed every 50 points
        const newSpeed = Math.max(50, 120 - Math.floor(state.score / 50) * 10);
        if (newSpeed !== state.speed) {
          state.speed = newSpeed;
          clearInterval(this._intervals[winId]);
          this._intervals[winId] = setInterval(tick, state.speed);
        }
      } else {
        state.snake.pop();
      }
    };

    const startGame = () => {
      state.snake = [{ x: 10, y: 10 }];
      state.dir = { x: 1, y: 0 };
      state.nextDir = { x: 1, y: 0 };
      state.score = 0;
      state.gameOver = false;
      state.running = true;
      state.speed = 120;
      updateScore();
      placeFood();
      const msgEl = document.getElementById(`snake-msg-${winId}`);
      if (msgEl) msgEl.textContent = 'Arrow keys / WASD to move';

      clearInterval(this._intervals[winId]);
      this._intervals[winId] = setInterval(tick, state.speed);
    };

    const setDirection = (dx, dy) => {
      // Prevent 180-degree turns
      if (state.dir.x === -dx && state.dir.y === -dy) return;
      if (state.dir.x === dx && state.dir.y === dy) return;
      state.nextDir = { x: dx, y: dy };
    };

    // Keyboard controls
    const onKey = (e) => {
      if (!document.getElementById(`snake-canvas-${winId}`)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!state.running || state.gameOver) startGame();
        return;
      }

      if (!state.running) return;

      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': e.preventDefault(); setDirection(0, -1); break;
        case 'ArrowDown': case 's': case 'S': e.preventDefault(); setDirection(0, 1); break;
        case 'ArrowLeft': case 'a': case 'A': e.preventDefault(); setDirection(-1, 0); break;
        case 'ArrowRight': case 'd': case 'D': e.preventDefault(); setDirection(1, 0); break;
      }
    };
    document.addEventListener('keydown', onKey);
    this._listeners[winId] = onKey;

    // Touch / swipe support
    let touchStart = null;
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (!state.running && !state.gameOver) { startGame(); return; }
      if (state.gameOver) { startGame(); return; }
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
      if (!touchStart || !state.running) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      touchStart = null;

      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return; // Too small

      if (Math.abs(dx) > Math.abs(dy)) {
        setDirection(dx > 0 ? 1 : -1, 0);
      } else {
        setDirection(0, dy > 0 ? 1 : -1);
      }
    });

    // Animation loop for rendering
    const renderLoop = () => {
      draw();
      this._animFrames[winId] = requestAnimationFrame(renderLoop);
    };
    this._animFrames[winId] = requestAnimationFrame(renderLoop);
  },

  destroy(winId) {
    clearInterval(this._intervals[winId]);
    delete this._intervals[winId];

    if (this._animFrames[winId]) {
      cancelAnimationFrame(this._animFrames[winId]);
      delete this._animFrames[winId];
    }

    if (this._listeners[winId]) {
      document.removeEventListener('keydown', this._listeners[winId]);
      delete this._listeners[winId];
    }
  }
};
