// Image Viewer App - View, zoom, rotate, and browse images
(function () {
  const instances = {};

  let stylesInjected = false;
  function injectStyles() {
    if (stylesInjected) return;
    stylesInjected = true;
    const style = document.createElement('style');
    style.textContent = `
      .imgv-app {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--bg-primary, #1e1e2e);
        color: var(--text-primary, #cdd6f4);
        font-family: var(--font-sans, 'Inter', 'Segoe UI', sans-serif);
        overflow: hidden;
        user-select: none;
      }

      /* ── Toolbar ── */
      .imgv-toolbar {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 10px;
        background: rgba(0,0,0,0.25);
        border-bottom: 1px solid rgba(255,255,255,0.08);
        flex-shrink: 0;
        flex-wrap: wrap;
      }
      .imgv-btn {
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 6px;
        color: var(--text-primary, #cdd6f4);
        height: 30px;
        min-width: 30px;
        padding: 0 8px;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s, border-color 0.15s;
        white-space: nowrap;
      }
      .imgv-btn:hover { background: rgba(255,255,255,0.12); }
      .imgv-btn:active { background: rgba(255,255,255,0.18); }
      .imgv-btn.active {
        background: var(--accent-primary, #e91e63);
        color: #fff;
        border-color: var(--accent-primary, #e91e63);
      }
      .imgv-btn:disabled { opacity: 0.35; cursor: default; pointer-events: none; }
      .imgv-separator {
        width: 1px;
        height: 22px;
        background: rgba(255,255,255,0.1);
        margin: 0 4px;
        flex-shrink: 0;
      }
      .imgv-zoom-label {
        font-size: 11px;
        color: var(--text-secondary, rgba(255,255,255,0.5));
        min-width: 42px;
        text-align: center;
        font-family: var(--font-mono, 'SF Mono', 'Fira Code', monospace);
      }
      .imgv-spacer { flex: 1; }

      /* ── Main area ── */
      .imgv-main {
        display: flex;
        flex: 1;
        overflow: hidden;
        position: relative;
      }

      /* ── Thumbnail strip ── */
      .imgv-strip {
        width: 90px;
        background: rgba(0,0,0,0.2);
        border-right: 1px solid rgba(255,255,255,0.06);
        overflow-y: auto;
        overflow-x: hidden;
        flex-shrink: 0;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .imgv-strip::-webkit-scrollbar { width: 4px; }
      .imgv-strip::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
      .imgv-thumb {
        width: 78px;
        height: 56px;
        border-radius: 4px;
        border: 2px solid transparent;
        cursor: pointer;
        object-fit: cover;
        transition: border-color 0.15s, opacity 0.15s;
        opacity: 0.65;
        background: rgba(255,255,255,0.04);
      }
      .imgv-thumb:hover { opacity: 0.85; }
      .imgv-thumb.active {
        border-color: var(--accent-primary, #e91e63);
        opacity: 1;
      }
      .imgv-thumb-name {
        font-size: 9px;
        color: var(--text-secondary, rgba(255,255,255,0.45));
        text-align: center;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        margin-top: 2px;
      }

      /* ── Canvas viewport ── */
      .imgv-viewport {
        flex: 1;
        overflow: hidden;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        background:
          linear-gradient(45deg, rgba(255,255,255,0.02) 25%, transparent 25%),
          linear-gradient(-45deg, rgba(255,255,255,0.02) 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.02) 75%),
          linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.02) 75%);
        background-size: 20px 20px;
        background-position: 0 0, 0 10px, 10px -10px, -10px 0;
      }
      .imgv-viewport img {
        max-width: none;
        max-height: none;
        transition: transform 0.2s ease;
        image-rendering: auto;
        pointer-events: none;
      }
      .imgv-empty-msg {
        color: var(--text-secondary, rgba(255,255,255,0.35));
        font-size: 14px;
        text-align: center;
        padding: 40px;
        line-height: 1.6;
      }

      /* ── Drop overlay ── */
      .imgv-drop-overlay {
        position: absolute;
        inset: 0;
        background: rgba(0,0,0,0.6);
        border: 3px dashed var(--accent-primary, #e91e63);
        border-radius: 8px;
        display: none;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 16px;
        font-weight: 600;
        z-index: 10;
        pointer-events: none;
      }
      .imgv-drop-overlay.visible { display: flex; }

      /* ── Info panel ── */
      .imgv-info-panel {
        width: 200px;
        background: rgba(0,0,0,0.2);
        border-left: 1px solid rgba(255,255,255,0.06);
        padding: 14px 12px;
        overflow-y: auto;
        flex-shrink: 0;
        display: none;
        font-size: 12px;
      }
      .imgv-info-panel.visible { display: block; }
      .imgv-info-title {
        font-size: 13px;
        font-weight: 600;
        margin-bottom: 12px;
        color: var(--text-primary, #cdd6f4);
      }
      .imgv-info-row {
        display: flex;
        justify-content: space-between;
        padding: 5px 0;
        border-bottom: 1px solid rgba(255,255,255,0.04);
      }
      .imgv-info-key {
        color: var(--text-secondary, rgba(255,255,255,0.5));
      }
      .imgv-info-val {
        color: var(--text-primary, #cdd6f4);
        font-family: var(--font-mono, 'SF Mono', 'Fira Code', monospace);
        text-align: right;
        max-width: 110px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* ── Status bar ── */
      .imgv-status {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 4px 12px;
        font-size: 11px;
        color: var(--text-secondary, rgba(255,255,255,0.4));
        background: rgba(0,0,0,0.15);
        border-top: 1px solid rgba(255,255,255,0.06);
        flex-shrink: 0;
        font-family: var(--font-mono, 'SF Mono', 'Fira Code', monospace);
      }

      /* ── Slideshow overlay ── */
      .imgv-slideshow-badge {
        position: absolute;
        top: 10px;
        right: 10px;
        background: var(--accent-primary, #e91e63);
        color: #fff;
        padding: 3px 10px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 600;
        z-index: 5;
        display: none;
        animation: imgvPulse 1.5s ease infinite;
      }
      .imgv-slideshow-badge.visible { display: block; }
      @keyframes imgvPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
      }
    `;
    document.head.appendChild(style);
  }

  // ── Generate demo images via canvas ──
  function generateSampleImages() {
    const samples = [
      {
        name: 'sunset.png',
        width: 640, height: 400,
        draw(ctx, w, h) {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#1a0533');
          g.addColorStop(0.35, '#6b1d5e');
          g.addColorStop(0.55, '#e8451c');
          g.addColorStop(0.7, '#f5a623');
          g.addColorStop(0.85, '#f7d794');
          g.addColorStop(1, '#2c3e50');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // sun
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.58, 50, 0, Math.PI * 2);
          ctx.fillStyle = '#ffe066';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.58, 50, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,224,102,0.3)';
          ctx.arc(w * 0.5, h * 0.58, 80, 0, Math.PI * 2);
          ctx.fill();
          // horizon water
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          ctx.fillRect(0, h * 0.72, w, h * 0.28);
          // reflection streaks
          for (let i = 0; i < 12; i++) {
            ctx.fillStyle = `rgba(255,200,80,${0.05 + Math.random() * 0.08})`;
            const rx = w * 0.35 + Math.random() * w * 0.3;
            const ry = h * 0.74 + Math.random() * h * 0.2;
            ctx.fillRect(rx, ry, 2 + Math.random() * 60, 1.5);
          }
        }
      },
      {
        name: 'abstract_art.png',
        width: 600, height: 600,
        draw(ctx, w, h) {
          ctx.fillStyle = '#0d0d1a';
          ctx.fillRect(0, 0, w, h);
          const colors = ['#e91e63', '#9c27b0', '#2196f3', '#00bcd4', '#ff9800', '#4caf50'];
          for (let i = 0; i < 35; i++) {
            ctx.save();
            ctx.globalAlpha = 0.15 + Math.random() * 0.35;
            ctx.fillStyle = colors[i % colors.length];
            ctx.translate(Math.random() * w, Math.random() * h);
            ctx.rotate(Math.random() * Math.PI * 2);
            const size = 30 + Math.random() * 160;
            if (i % 3 === 0) {
              ctx.beginPath();
              ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
              ctx.fill();
            } else if (i % 3 === 1) {
              ctx.fillRect(-size / 2, -size / 2, size, size);
            } else {
              ctx.beginPath();
              ctx.moveTo(0, -size / 2);
              ctx.lineTo(size / 2, size / 2);
              ctx.lineTo(-size / 2, size / 2);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
          // overlay glow
          const rg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.5);
          rg.addColorStop(0, 'rgba(233,30,99,0.12)');
          rg.addColorStop(1, 'transparent');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, w, h);
        }
      },
      {
        name: 'code_screenshot.png',
        width: 720, height: 440,
        draw(ctx, w, h) {
          // editor background
          ctx.fillStyle = '#1e1e2e';
          ctx.fillRect(0, 0, w, h);
          // gutter
          ctx.fillStyle = '#181825';
          ctx.fillRect(0, 0, 48, h);
          const lines = [
            { num: 1,  color: '#89b4fa', text: 'import' , rest: [{ c: '#a6e3a1', t: ' { useState }' }, { c: '#89b4fa', t: ' from' }, { c: '#a6e3a1', t: " 'react'" }] },
            { num: 2,  color: '#cdd6f4', text: '' },
            { num: 3,  color: '#cba6f7', text: 'function', rest: [{ c: '#89dceb', t: ' App' }, { c: '#f9e2af', t: '()' }, { c: '#cdd6f4', t: ' {' }] },
            { num: 4,  color: '#cdd6f4', text: '  ', rest: [{ c: '#89b4fa', t: 'const' }, { c: '#cdd6f4', t: ' [' }, { c: '#f38ba8', t: 'count' }, { c: '#cdd6f4', t: ', ' }, { c: '#f38ba8', t: 'setCount' }, { c: '#cdd6f4', t: '] = ' }, { c: '#89dceb', t: 'useState' }, { c: '#f9e2af', t: '(0)' }] },
            { num: 5,  color: '#cdd6f4', text: '' },
            { num: 6,  color: '#cdd6f4', text: '  ', rest: [{ c: '#89b4fa', t: 'return' }, { c: '#cdd6f4', t: ' (' }] },
            { num: 7,  color: '#cdd6f4', text: '    ', rest: [{ c: '#89b4fa', t: '<' }, { c: '#f38ba8', t: 'div' }, { c: '#89b4fa', t: '>' }] },
            { num: 8,  color: '#cdd6f4', text: '      ', rest: [{ c: '#89b4fa', t: '<' }, { c: '#f38ba8', t: 'h1' }, { c: '#89b4fa', t: '>' }, { c: '#a6e3a1', t: 'Count: {count}' }, { c: '#89b4fa', t: '</' }, { c: '#f38ba8', t: 'h1' }, { c: '#89b4fa', t: '>' }] },
            { num: 9,  color: '#cdd6f4', text: '      ', rest: [{ c: '#89b4fa', t: '<' }, { c: '#f38ba8', t: 'button' }, { c: '#f9e2af', t: ' onClick' }, { c: '#cdd6f4', t: '={() => ' }, { c: '#89dceb', t: 'setCount' }, { c: '#cdd6f4', t: '(c => c+1)}' }, { c: '#89b4fa', t: '>' }] },
            { num: 10, color: '#a6e3a1', text: '        Click me' },
            { num: 11, color: '#cdd6f4', text: '      ', rest: [{ c: '#89b4fa', t: '</' }, { c: '#f38ba8', t: 'button' }, { c: '#89b4fa', t: '>' }] },
            { num: 12, color: '#cdd6f4', text: '    ', rest: [{ c: '#89b4fa', t: '</' }, { c: '#f38ba8', t: 'div' }, { c: '#89b4fa', t: '>' }] },
            { num: 13, color: '#cdd6f4', text: '  )' },
            { num: 14, color: '#cdd6f4', text: '}' },
          ];
          ctx.font = '13px monospace';
          lines.forEach((line, i) => {
            const y = 24 + i * 28;
            // line number
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.textAlign = 'right';
            ctx.fillText(String(line.num), 40, y);
            ctx.textAlign = 'left';
            let x = 60;
            ctx.fillStyle = line.color;
            ctx.fillText(line.text, x, y);
            x += ctx.measureText(line.text).width;
            if (line.rest) {
              line.rest.forEach(part => {
                ctx.fillStyle = part.c;
                ctx.fillText(part.t, x, y);
                x += ctx.measureText(part.t).width;
              });
            }
          });
        }
      },
      {
        name: 'gradient_mesh.png',
        width: 500, height: 500,
        draw(ctx, w, h) {
          ctx.fillStyle = '#0a0a1a';
          ctx.fillRect(0, 0, w, h);
          const spots = [
            { x: 0.2, y: 0.3, r: 220, color: 'rgba(156,39,176,0.5)' },
            { x: 0.7, y: 0.2, r: 200, color: 'rgba(33,150,243,0.5)' },
            { x: 0.5, y: 0.7, r: 250, color: 'rgba(233,30,99,0.4)' },
            { x: 0.8, y: 0.8, r: 180, color: 'rgba(0,188,212,0.45)' },
            { x: 0.15, y: 0.85, r: 160, color: 'rgba(76,175,80,0.35)' }
          ];
          spots.forEach(s => {
            const rg = ctx.createRadialGradient(s.x * w, s.y * h, 0, s.x * w, s.y * h, s.r);
            rg.addColorStop(0, s.color);
            rg.addColorStop(1, 'transparent');
            ctx.fillStyle = rg;
            ctx.fillRect(0, 0, w, h);
          });
          // grid overlay
          ctx.strokeStyle = 'rgba(255,255,255,0.04)';
          ctx.lineWidth = 1;
          for (let x = 0; x < w; x += 25) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
          }
          for (let y = 0; y < h; y += 25) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          }
        }
      },
      {
        name: 'mountain_landscape.png',
        width: 700, height: 420,
        draw(ctx, w, h) {
          // sky
          const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
          sky.addColorStop(0, '#0b1628');
          sky.addColorStop(1, '#1a3a5c');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, h);
          // stars
          for (let i = 0; i < 80; i++) {
            ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`;
            ctx.fillRect(Math.random() * w, Math.random() * h * 0.5, 1.5, 1.5);
          }
          // distant mountains
          ctx.fillStyle = '#1a2744';
          ctx.beginPath(); ctx.moveTo(0, h * 0.55);
          ctx.lineTo(w * 0.15, h * 0.3); ctx.lineTo(w * 0.3, h * 0.48);
          ctx.lineTo(w * 0.5, h * 0.22); ctx.lineTo(w * 0.65, h * 0.42);
          ctx.lineTo(w * 0.82, h * 0.28); ctx.lineTo(w, h * 0.45);
          ctx.lineTo(w, h * 0.55); ctx.closePath(); ctx.fill();
          // near mountains
          ctx.fillStyle = '#111d33';
          ctx.beginPath(); ctx.moveTo(0, h * 0.7);
          ctx.lineTo(w * 0.1, h * 0.45); ctx.lineTo(w * 0.25, h * 0.6);
          ctx.lineTo(w * 0.4, h * 0.38); ctx.lineTo(w * 0.55, h * 0.55);
          ctx.lineTo(w * 0.72, h * 0.4); ctx.lineTo(w * 0.9, h * 0.52);
          ctx.lineTo(w, h * 0.6); ctx.lineTo(w, h * 0.7); ctx.closePath(); ctx.fill();
          // ground / lake
          const lake = ctx.createLinearGradient(0, h * 0.7, 0, h);
          lake.addColorStop(0, '#0a1628');
          lake.addColorStop(1, '#06101f');
          ctx.fillStyle = lake;
          ctx.fillRect(0, h * 0.7, w, h * 0.3);
          // moon
          ctx.beginPath();
          ctx.arc(w * 0.75, h * 0.18, 28, 0, Math.PI * 2);
          ctx.fillStyle = '#e8e8d0';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(w * 0.75 + 10, h * 0.18 - 5, 24, 0, Math.PI * 2);
          ctx.fillStyle = '#0b1628';
          ctx.fill();
        }
      },
      {
        name: 'pixel_pattern.png',
        width: 480, height: 480,
        draw(ctx, w, h) {
          const size = 24;
          const cols = w / size;
          const rows = h / size;
          const palette = ['#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#00bcd4', '#009688', '#4caf50', '#ff9800'];
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const ci = Math.floor(Math.sin(r * 0.3 + c * 0.5) * 4.5 + 4.5);
              ctx.fillStyle = palette[ci % palette.length];
              ctx.globalAlpha = 0.5 + 0.5 * Math.cos(r * 0.4 - c * 0.3);
              ctx.fillRect(c * size, r * size, size - 1, size - 1);
            }
          }
          ctx.globalAlpha = 1;
        }
      },
      {
        name: 'neon_circles.png',
        width: 560, height: 560,
        draw(ctx, w, h) {
          ctx.fillStyle = '#0a0a0f';
          ctx.fillRect(0, 0, w, h);
          const neonColors = [
            ['#ff006e', 'rgba(255,0,110,0.2)'],
            ['#00f5d4', 'rgba(0,245,212,0.2)'],
            ['#fee440', 'rgba(254,228,64,0.15)'],
            ['#8338ec', 'rgba(131,56,236,0.2)'],
            ['#3a86ff', 'rgba(58,134,255,0.2)']
          ];
          for (let i = 0; i < 18; i++) {
            const [stroke, glow] = neonColors[i % neonColors.length];
            const cx = 80 + Math.random() * (w - 160);
            const cy = 80 + Math.random() * (h - 160);
            const r = 30 + Math.random() * 100;
            // glow
            ctx.beginPath();
            ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
            ctx.strokeStyle = glow;
            ctx.lineWidth = 16;
            ctx.stroke();
            // ring
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    return samples.map(s => {
      canvas.width = s.width;
      canvas.height = s.height;
      ctx.clearRect(0, 0, s.width, s.height);
      s.draw(ctx, s.width, s.height);
      return {
        name: s.name,
        dataUrl: canvas.toDataURL('image/png'),
        width: s.width,
        height: s.height,
        size: Math.round(canvas.toDataURL('image/png').length * 0.75) // approximate byte size
      };
    });
  }

  // ── Build UI ──
  function buildUI(bodyEl, winId) {
    bodyEl.innerHTML = `
      <div class="imgv-app" id="imgv-${winId}">
        <div class="imgv-toolbar">
          <button class="imgv-btn" data-action="prev" title="Previous image (Left)">&#9664;</button>
          <button class="imgv-btn" data-action="next" title="Next image (Right)">&#9654;</button>
          <div class="imgv-separator"></div>
          <button class="imgv-btn" data-action="zoom-in" title="Zoom in (+)">&#43;</button>
          <button class="imgv-btn" data-action="zoom-out" title="Zoom out (-)">&#8722;</button>
          <span class="imgv-zoom-label" id="imgv-zoom-${winId}">100%</span>
          <button class="imgv-btn" data-action="fit" title="Fit to window">Fit</button>
          <button class="imgv-btn" data-action="actual" title="Actual size (1:1)">1:1</button>
          <div class="imgv-separator"></div>
          <button class="imgv-btn" data-action="rotate-ccw" title="Rotate left">&#8634;</button>
          <button class="imgv-btn" data-action="rotate-cw" title="Rotate right">&#8635;</button>
          <div class="imgv-separator"></div>
          <button class="imgv-btn" data-action="slideshow" title="Slideshow">&#9654;&#9654;</button>
          <div class="imgv-spacer"></div>
          <button class="imgv-btn" data-action="info" title="Toggle info panel">&#9432;</button>
        </div>
        <div class="imgv-main">
          <div class="imgv-strip" id="imgv-strip-${winId}"></div>
          <div class="imgv-viewport" id="imgv-viewport-${winId}">
            <img id="imgv-img-${winId}" style="display:none;" />
            <div class="imgv-empty-msg" id="imgv-empty-${winId}">
              No image loaded.<br>Select a thumbnail or drag &amp; drop an image file.
            </div>
            <div class="imgv-drop-overlay" id="imgv-drop-${winId}">Drop image here</div>
            <div class="imgv-slideshow-badge" id="imgv-slideshow-badge-${winId}">SLIDESHOW</div>
          </div>
          <div class="imgv-info-panel" id="imgv-info-${winId}">
            <div class="imgv-info-title">Image Info</div>
            <div id="imgv-info-body-${winId}"></div>
          </div>
        </div>
        <div class="imgv-status" id="imgv-status-${winId}">
          <span id="imgv-status-left-${winId}">No image</span>
          <span id="imgv-status-right-${winId}"></span>
        </div>
      </div>
    `;
  }

  // ── Instance logic ──
  function initInstance(bodyEl, winId) {
    injectStyles();
    buildUI(bodyEl, winId);

    const images = generateSampleImages();

    const state = {
      images,
      currentIndex: -1,
      zoom: 1,
      rotation: 0,
      slideshowActive: false,
      slideshowTimer: null,
      infoPanelVisible: false,
      _handlers: []
    };
    instances[winId] = state;

    // DOM refs
    const root = document.getElementById(`imgv-${winId}`);
    const strip = document.getElementById(`imgv-strip-${winId}`);
    const viewport = document.getElementById(`imgv-viewport-${winId}`);
    const img = document.getElementById(`imgv-img-${winId}`);
    const emptyMsg = document.getElementById(`imgv-empty-${winId}`);
    const dropOverlay = document.getElementById(`imgv-drop-${winId}`);
    const zoomLabel = document.getElementById(`imgv-zoom-${winId}`);
    const infoPanel = document.getElementById(`imgv-info-${winId}`);
    const infoBody = document.getElementById(`imgv-info-body-${winId}`);
    const statusLeft = document.getElementById(`imgv-status-left-${winId}`);
    const statusRight = document.getElementById(`imgv-status-right-${winId}`);
    const slideshowBadge = document.getElementById(`imgv-slideshow-badge-${winId}`);

    // ── Build thumbnail strip ──
    function buildStrip() {
      strip.innerHTML = '';
      state.images.forEach((im, i) => {
        const wrapper = document.createElement('div');
        wrapper.style.textAlign = 'center';

        const thumb = document.createElement('img');
        thumb.src = im.dataUrl;
        thumb.className = 'imgv-thumb' + (i === state.currentIndex ? ' active' : '');
        thumb.title = im.name;
        thumb.addEventListener('click', () => selectImage(i));

        const label = document.createElement('div');
        label.className = 'imgv-thumb-name';
        label.textContent = im.name;

        wrapper.appendChild(thumb);
        wrapper.appendChild(label);
        strip.appendChild(wrapper);
      });
    }

    // ── Select image ──
    function selectImage(index) {
      if (index < 0 || index >= state.images.length) return;
      state.currentIndex = index;
      state.zoom = 1;
      state.rotation = 0;
      const im = state.images[index];
      img.src = im.dataUrl;
      img.style.display = 'block';
      emptyMsg.style.display = 'none';
      applyTransform();
      updateInfo();
      updateStatus();
      updateThumbs();
      fitToWindow();
    }

    // ── Apply CSS transform ──
    function applyTransform() {
      img.style.transform = `scale(${state.zoom}) rotate(${state.rotation}deg)`;
      zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
    }

    // ── Fit to window ──
    function fitToWindow() {
      if (state.currentIndex < 0) return;
      const im = state.images[state.currentIndex];
      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight;
      const isRotated = (state.rotation % 180 !== 0);
      const iw = isRotated ? im.height : im.width;
      const ih = isRotated ? im.width : im.height;
      const scale = Math.min(vw / iw, vh / ih, 1);
      state.zoom = Math.round(scale * 100) / 100;
      applyTransform();
    }

    // ── Update thumbnail active state ──
    function updateThumbs() {
      const thumbs = strip.querySelectorAll('.imgv-thumb');
      thumbs.forEach((t, i) => {
        t.classList.toggle('active', i === state.currentIndex);
      });
    }

    // ── Update info panel ──
    function updateInfo() {
      if (state.currentIndex < 0) {
        infoBody.innerHTML = '<div style="color:rgba(255,255,255,0.3);padding:10px;">No image selected</div>';
        return;
      }
      const im = state.images[state.currentIndex];
      const sizeStr = im.size < 1024 ? im.size + ' B'
        : im.size < 1024 * 1024 ? (im.size / 1024).toFixed(1) + ' KB'
        : (im.size / (1024 * 1024)).toFixed(1) + ' MB';
      const rows = [
        ['Filename', im.name],
        ['Width', im.width + ' px'],
        ['Height', im.height + ' px'],
        ['Aspect', (im.width / im.height).toFixed(2)],
        ['Size', sizeStr],
        ['Zoom', Math.round(state.zoom * 100) + '%'],
        ['Rotation', state.rotation + '\u00B0'],
        ['Index', (state.currentIndex + 1) + ' / ' + state.images.length]
      ];
      infoBody.innerHTML = rows.map(([k, v]) =>
        `<div class="imgv-info-row"><span class="imgv-info-key">${k}</span><span class="imgv-info-val">${v}</span></div>`
      ).join('');
    }

    // ── Update status bar ──
    function updateStatus() {
      if (state.currentIndex < 0) {
        statusLeft.textContent = 'No image';
        statusRight.textContent = `${state.images.length} image(s)`;
        return;
      }
      const im = state.images[state.currentIndex];
      statusLeft.textContent = `${im.name}  ${im.width}\u00D7${im.height}`;
      statusRight.textContent = `${state.currentIndex + 1} / ${state.images.length}`;
    }

    // ── Slideshow ──
    function toggleSlideshow() {
      if (state.slideshowActive) {
        stopSlideshow();
      } else {
        startSlideshow();
      }
    }

    function startSlideshow() {
      if (state.images.length < 2) return;
      if (state.currentIndex < 0) selectImage(0);
      state.slideshowActive = true;
      slideshowBadge.classList.add('visible');
      root.querySelector('[data-action="slideshow"]').classList.add('active');
      state.slideshowTimer = setInterval(() => {
        const next = (state.currentIndex + 1) % state.images.length;
        selectImage(next);
      }, 3000);
    }

    function stopSlideshow() {
      state.slideshowActive = false;
      slideshowBadge.classList.remove('visible');
      const btn = root.querySelector('[data-action="slideshow"]');
      if (btn) btn.classList.remove('active');
      if (state.slideshowTimer) {
        clearInterval(state.slideshowTimer);
        state.slideshowTimer = null;
      }
    }

    // ── Toolbar actions ──
    function handleAction(action) {
      switch (action) {
        case 'prev':
          stopSlideshow();
          if (state.images.length > 0) {
            selectImage(state.currentIndex <= 0 ? state.images.length - 1 : state.currentIndex - 1);
          }
          break;
        case 'next':
          stopSlideshow();
          if (state.images.length > 0) {
            selectImage((state.currentIndex + 1) % state.images.length);
          }
          break;
        case 'zoom-in':
          state.zoom = Math.min(state.zoom * 1.25, 10);
          applyTransform();
          updateInfo();
          break;
        case 'zoom-out':
          state.zoom = Math.max(state.zoom / 1.25, 0.05);
          applyTransform();
          updateInfo();
          break;
        case 'fit':
          fitToWindow();
          updateInfo();
          break;
        case 'actual':
          state.zoom = 1;
          applyTransform();
          updateInfo();
          break;
        case 'rotate-cw':
          state.rotation = (state.rotation + 90) % 360;
          applyTransform();
          updateInfo();
          break;
        case 'rotate-ccw':
          state.rotation = (state.rotation - 90 + 360) % 360;
          applyTransform();
          updateInfo();
          break;
        case 'slideshow':
          toggleSlideshow();
          break;
        case 'info':
          state.infoPanelVisible = !state.infoPanelVisible;
          infoPanel.classList.toggle('visible', state.infoPanelVisible);
          root.querySelector('[data-action="info"]').classList.toggle('active', state.infoPanelVisible);
          updateInfo();
          break;
      }
    }

    // ── Toolbar click delegation ──
    const toolbar = root.querySelector('.imgv-toolbar');
    toolbar.addEventListener('click', (e) => {
      const btn = e.target.closest('.imgv-btn');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action) handleAction(action);
    });

    // ── Mouse wheel zoom ──
    function onWheel(e) {
      if (state.currentIndex < 0) return;
      e.preventDefault();
      if (e.deltaY < 0) {
        state.zoom = Math.min(state.zoom * 1.1, 10);
      } else {
        state.zoom = Math.max(state.zoom / 1.1, 0.05);
      }
      applyTransform();
      updateInfo();
    }
    viewport.addEventListener('wheel', onWheel, { passive: false });

    // ── Keyboard shortcuts ──
    function onKeyDown(e) {
      // Only handle if this viewer's window is focused/active
      if (!root.closest('.window.active') && !root.closest('.window:focus-within')) return;
      switch (e.key) {
        case 'ArrowLeft':  handleAction('prev'); e.preventDefault(); break;
        case 'ArrowRight': handleAction('next'); e.preventDefault(); break;
        case '+': case '=': handleAction('zoom-in'); e.preventDefault(); break;
        case '-':           handleAction('zoom-out'); e.preventDefault(); break;
        case 'r': case 'R': handleAction(e.shiftKey ? 'rotate-ccw' : 'rotate-cw'); e.preventDefault(); break;
        case 'f': case 'F': handleAction('fit'); e.preventDefault(); break;
        case '0':           handleAction('actual'); e.preventDefault(); break;
        case ' ':           handleAction('slideshow'); e.preventDefault(); break;
        case 'i': case 'I': handleAction('info'); e.preventDefault(); break;
      }
    }
    document.addEventListener('keydown', onKeyDown);
    state._handlers.push(['keydown', onKeyDown, document]);

    // ── Drag and drop ──
    let dragCounter = 0;

    function onDragEnter(e) {
      e.preventDefault();
      dragCounter++;
      dropOverlay.classList.add('visible');
    }
    function onDragOver(e) {
      e.preventDefault();
    }
    function onDragLeave(e) {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        dropOverlay.classList.remove('visible');
      }
    }
    function onDrop(e) {
      e.preventDefault();
      dragCounter = 0;
      dropOverlay.classList.remove('visible');

      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;

      Array.from(files).forEach(file => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const tmpImg = new Image();
          tmpImg.onload = () => {
            state.images.push({
              name: file.name,
              dataUrl: ev.target.result,
              width: tmpImg.naturalWidth,
              height: tmpImg.naturalHeight,
              size: file.size
            });
            buildStrip();
            selectImage(state.images.length - 1);
          };
          tmpImg.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    viewport.addEventListener('dragenter', onDragEnter);
    viewport.addEventListener('dragover', onDragOver);
    viewport.addEventListener('dragleave', onDragLeave);
    viewport.addEventListener('drop', onDrop);

    // ── VFS integration ──
    // If VFS is available, try to load images from /home/rastaman/Pictures
    if (typeof VFS !== 'undefined' && VFS.listDir) {
      (async () => {
        try {
          const items = await VFS.listDir('/home/rastaman/Pictures');
          if (items && items.length > 0) {
            for (const item of items) {
              if (item.type === 'file') {
                const name = (item.path || '').split('/').pop();
                const ext = name.split('.').pop().toLowerCase();
                if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'bmp'].includes(ext)) {
                  if (item.content && item.content.startsWith('data:image')) {
                    const tmpImg = new Image();
                    await new Promise(resolve => {
                      tmpImg.onload = resolve;
                      tmpImg.onerror = resolve;
                      tmpImg.src = item.content;
                    });
                    state.images.push({
                      name,
                      dataUrl: item.content,
                      width: tmpImg.naturalWidth || 0,
                      height: tmpImg.naturalHeight || 0,
                      size: item.content.length
                    });
                  }
                }
              }
            }
            buildStrip();
            updateStatus();
          }
        } catch (_) { /* VFS not available or path doesn't exist */ }
      })();
    }

    // ── Initialize ──
    buildStrip();
    updateStatus();

    // Auto-select first image
    if (state.images.length > 0) {
      selectImage(0);
    }
  }

  // ── Destroy ──
  function destroyInstance(winId) {
    const state = instances[winId];
    if (!state) return;

    // Stop slideshow
    if (state.slideshowTimer) {
      clearInterval(state.slideshowTimer);
    }

    // Remove event listeners
    if (state._handlers) {
      state._handlers.forEach(([event, handler, target]) => {
        target.removeEventListener(event, handler);
      });
    }

    delete instances[winId];
  }

  // ── Register ──
  window.AppRegistry = window.AppRegistry || {};
  window.AppRegistry['image-viewer'] = {
    init: initInstance,
    destroy: destroyInstance
  };
})();
