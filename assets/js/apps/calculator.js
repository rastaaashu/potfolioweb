// Calculator App - Scientific Calculator
(function () {
  window.AppRegistry = window.AppRegistry || {};

  window.AppRegistry['calculator'] = {
    init(bodyEl, winId) {
      // State per window
      const state = {
        expression: '',
        result: '0',
        lastResult: null,
        waitingForOperand: false
      };

      bodyEl.innerHTML = `
        <div class="calculator-app">
          <div class="calc-display">
            <div class="calc-expression" id="expr-${winId}">&nbsp;</div>
            <div class="calc-result" id="result-${winId}">0</div>
          </div>
          <div class="calc-buttons" id="btns-${winId}"></div>
        </div>
      `;

      const exprEl = document.getElementById(`expr-${winId}`);
      const resultEl = document.getElementById(`result-${winId}`);
      const btnsEl = document.getElementById(`btns-${winId}`);

      const style = document.createElement('style');
      style.id = `calc-style-${winId}`;
      style.textContent = `
        .calculator-app {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--window-bg, #1e1e2e);
          font-family: 'SF Mono', 'Fira Code', monospace;
        }
        .calc-display {
          padding: 16px 20px 12px;
          text-align: right;
          min-height: 90px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        .calc-expression {
          font-size: 14px;
          color: rgba(255,255,255,0.45);
          min-height: 20px;
          word-break: break-all;
          margin-bottom: 4px;
        }
        .calc-result {
          font-size: 36px;
          font-weight: 600;
          color: var(--text-primary, #cdd6f4);
          word-break: break-all;
          line-height: 1.2;
        }
        .calc-buttons {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
          padding: 10px;
          flex: 1;
        }
        .calc-btn {
          border: none;
          border-radius: 8px;
          font-size: 15px;
          font-family: inherit;
          font-weight: 500;
          cursor: pointer;
          background: rgba(255,255,255,0.06);
          color: var(--text-primary, #cdd6f4);
          transition: background 0.15s, transform 0.1s;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 0;
        }
        .calc-btn:hover { background: rgba(255,255,255,0.12); }
        .calc-btn:active { transform: scale(0.95); }
        .calc-btn.operator {
          background: rgba(137,180,250,0.15);
          color: #89b4fa;
        }
        .calc-btn.operator:hover { background: rgba(137,180,250,0.25); }
        .calc-btn.equals {
          background: rgba(166,227,161,0.2);
          color: #a6e3a1;
          font-weight: 700;
        }
        .calc-btn.equals:hover { background: rgba(166,227,161,0.3); }
        .calc-btn.func {
          background: rgba(245,194,231,0.1);
          color: #f5c2e7;
          font-size: 13px;
        }
        .calc-btn.func:hover { background: rgba(245,194,231,0.2); }
        .calc-btn.wide {
          grid-column: span 2;
        }
      `;
      document.head.appendChild(style);

      // Button layout: [label, type, value]
      const buttons = [
        ['sin', 'func', 'sin'],   ['cos', 'func', 'cos'],   ['tan', 'func', 'tan'],   ['C', 'func', 'clear'],
        ['log', 'func', 'log'],   ['ln', 'func', 'ln'],     ['sqrt', 'func', 'sqrt'],  ['%', 'operator', '%'],
        ['x\u00B2', 'func', 'sq'],  ['x\u02B8', 'operator', '^'], ['(', 'func', '('],       [')', 'func', ')'],
        ['\u03C0', 'func', 'pi'],   ['e', 'func', 'euler'],  ['+/-', 'func', 'negate'], ['/', 'operator', '/'],
        ['7', 'num', '7'],         ['8', 'num', '8'],         ['9', 'num', '9'],         ['*', 'operator', '*'],
        ['4', 'num', '4'],         ['5', 'num', '5'],         ['6', 'num', '6'],         ['-', 'operator', '-'],
        ['1', 'num', '1'],         ['2', 'num', '2'],         ['3', 'num', '3'],         ['+', 'operator', '+'],
        ['0', 'num wide', '0'],    ['.', 'num', '.'],         ['=', 'equals', '=']
      ];

      buttons.forEach(([label, type, value]) => {
        const btn = document.createElement('button');
        const classes = ['calc-btn'];
        if (type === 'operator') classes.push('operator');
        else if (type === 'equals') classes.push('equals');
        else if (type === 'func') classes.push('func');
        if (type === 'num wide') classes.push('wide');
        btn.className = classes.join(' ');
        btn.textContent = label;
        btn.addEventListener('click', () => handleInput(value));
        btnsEl.appendChild(btn);
      });

      function updateDisplay() {
        exprEl.textContent = state.expression || '\u00A0';
        resultEl.textContent = state.result;
      }

      function handleInput(val) {
        switch (val) {
          case 'clear':
            state.expression = '';
            state.result = '0';
            state.lastResult = null;
            break;
          case '=':
            evaluate();
            break;
          case 'sin':
          case 'cos':
          case 'tan':
          case 'log':
          case 'ln':
          case 'sqrt':
            state.expression += val + '(';
            break;
          case 'sq':
            state.expression += '^2';
            break;
          case '^':
            state.expression += '^';
            break;
          case 'pi':
            state.expression += '\u03C0';
            break;
          case 'euler':
            state.expression += 'e';
            break;
          case 'negate':
            negateLastNumber();
            break;
          case '%':
            state.expression += '%';
            break;
          default:
            // Numbers, operators, parens, dot
            state.expression += val;
            break;
        }
        updateDisplay();
      }

      function negateLastNumber() {
        const expr = state.expression;
        // Find the last number in the expression and negate it
        const match = expr.match(/(.*?)(-?\d+\.?\d*)$/);
        if (match) {
          const prefix = match[1];
          const num = match[2];
          if (num.startsWith('-')) {
            state.expression = prefix + num.slice(1);
          } else {
            state.expression = prefix + '(-' + num + ')';
          }
        }
      }

      function evaluate() {
        if (!state.expression) return;
        try {
          let expr = state.expression;
          // Replace symbols with JS equivalents
          expr = expr.replace(/\u03C0/g, '(Math.PI)');
          expr = expr.replace(/(?<![a-zA-Z])e(?![a-zA-Z(])/g, '(Math.E)');
          expr = expr.replace(/sin\(/g, 'Math.sin(');
          expr = expr.replace(/cos\(/g, 'Math.cos(');
          expr = expr.replace(/tan\(/g, 'Math.tan(');
          expr = expr.replace(/log\(/g, 'Math.log10(');
          expr = expr.replace(/ln\(/g, 'Math.log(');
          expr = expr.replace(/sqrt\(/g, 'Math.sqrt(');
          expr = expr.replace(/(\d+(?:\.\d+)?)\^(\d+(?:\.\d+)?)/g, 'Math.pow($1,$2)');
          // Handle remaining ^ with parens: e.g. (expr)^(expr)
          expr = expr.replace(/\)\^/g, ')**');
          expr = expr.replace(/%/g, '/100');

          // Auto-close unclosed parens
          let open = (expr.match(/\(/g) || []).length;
          let close = (expr.match(/\)/g) || []).length;
          while (close < open) { expr += ')'; close++; }

          // Evaluate
          const fn = new Function('return (' + expr + ')');
          let result = fn();

          if (typeof result !== 'number' || !isFinite(result)) {
            state.result = isNaN(result) ? 'Error' : (result > 0 ? '\u221E' : '-\u221E');
          } else {
            // Round to avoid floating point weirdness
            result = parseFloat(result.toPrecision(12));
            state.result = String(result);
            state.lastResult = result;
          }
        } catch (e) {
          state.result = 'Error';
        }
      }

      // Keyboard support
      const keyHandler = (e) => {
        // Only handle if this window is focused
        const winEl = document.getElementById(winId);
        if (!winEl || !winEl.classList.contains('focused')) return;
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        const key = e.key;
        if (/^[0-9]$/.test(key)) { handleInput(key); e.preventDefault(); }
        else if (key === '+') { handleInput('+'); e.preventDefault(); }
        else if (key === '-') { handleInput('-'); e.preventDefault(); }
        else if (key === '*') { handleInput('*'); e.preventDefault(); }
        else if (key === '/') { handleInput('/'); e.preventDefault(); }
        else if (key === '.') { handleInput('.'); e.preventDefault(); }
        else if (key === '(' || key === ')') { handleInput(key); e.preventDefault(); }
        else if (key === '%') { handleInput('%'); e.preventDefault(); }
        else if (key === '^') { handleInput('^'); e.preventDefault(); }
        else if (key === 'Enter' || key === '=') { handleInput('='); e.preventDefault(); }
        else if (key === 'Escape' || key === 'c' || key === 'C') { handleInput('clear'); e.preventDefault(); }
        else if (key === 'Backspace') {
          state.expression = state.expression.slice(0, -1);
          updateDisplay();
          e.preventDefault();
        }
      };
      document.addEventListener('keydown', keyHandler);

      // Store cleanup reference
      bodyEl._calcCleanup = keyHandler;

      updateDisplay();
    },

    destroy(winId) {
      const bodyEl = document.getElementById(`body-${winId}`);
      if (bodyEl && bodyEl._calcCleanup) {
        document.removeEventListener('keydown', bodyEl._calcCleanup);
      }
      const style = document.getElementById(`calc-style-${winId}`);
      if (style) style.remove();
    }
  };
})();
