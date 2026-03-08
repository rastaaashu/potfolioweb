// AI Chat App
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry['ai-chat'] = {
  _listeners: {},

  init(bodyEl, winId) {
    this._injectStyles();

    bodyEl.innerHTML = `
      <div class="ai-chat-app" id="ai-chat-${winId}">
        <div class="chat-messages" id="chat-msgs-${winId}"></div>
        <div class="chat-input-area">
          <textarea class="chat-input" id="chat-input-${winId}" placeholder="Type a message..." rows="1"></textarea>
          <button class="chat-send" id="chat-send-${winId}">Send</button>
        </div>
      </div>
    `;

    this._loadHistory(winId);
    this._setupHandlers(winId);
    this._checkApiKey(winId);
  },

  _injectStyles() {
    if (document.getElementById('ai-chat-styles')) return;
    const style = document.createElement('style');
    style.id = 'ai-chat-styles';
    style.textContent = `
      .ai-chat-app {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: #1a1a2e;
        font-family: 'Segoe UI', sans-serif;
      }
      .chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .chat-message {
        max-width: 85%;
        padding: 8px 12px;
        border-radius: 10px;
        font-size: 13px;
        line-height: 1.5;
        word-wrap: break-word;
        white-space: pre-wrap;
      }
      .chat-message.user {
        align-self: flex-end;
        background: #00e676;
        color: #111;
        border-bottom-right-radius: 2px;
      }
      .chat-message.assistant {
        align-self: flex-start;
        background: #16213e;
        color: #e0e0e0;
        border: 1px solid rgba(0,230,118,0.15);
        border-bottom-left-radius: 2px;
      }
      .chat-message.system-msg {
        align-self: center;
        background: rgba(255,255,255,0.05);
        color: #888;
        font-size: 12px;
        text-align: center;
        max-width: 90%;
      }
      .chat-typing {
        align-self: flex-start;
        color: #888;
        font-size: 12px;
        padding: 8px 12px;
      }
      .chat-typing .dots span {
        animation: chatBlink 1.4s infinite;
        font-size: 18px;
        line-height: 1;
      }
      .chat-typing .dots span:nth-child(2) { animation-delay: 0.2s; }
      .chat-typing .dots span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes chatBlink {
        0%, 60%, 100% { opacity: 0.2; }
        30% { opacity: 1; }
      }
      .chat-input-area {
        display: flex;
        gap: 6px;
        padding: 8px 12px;
        background: #111;
        border-top: 1px solid rgba(0,230,118,0.15);
      }
      .chat-input {
        flex: 1;
        background: #1a1a2e;
        border: 1px solid rgba(0,230,118,0.2);
        border-radius: 6px;
        color: #e0e0e0;
        padding: 8px 10px;
        font-size: 13px;
        font-family: inherit;
        resize: none;
        max-height: 100px;
        outline: none;
        transition: border-color 0.2s;
      }
      .chat-input:focus {
        border-color: #00e676;
      }
      .chat-send {
        background: #00e676;
        color: #111;
        border: none;
        border-radius: 6px;
        padding: 8px 16px;
        font-weight: 600;
        cursor: pointer;
        font-size: 13px;
        transition: background 0.2s;
        white-space: nowrap;
      }
      .chat-send:hover {
        background: #00c864;
      }
      .chat-send:disabled {
        opacity: 0.5;
        cursor: default;
      }
    `;
    document.head.appendChild(style);
  },

  _getApiKey() {
    return localStorage.getItem('rastaman-anthropic-key') || '';
  },

  _getHistoryKey(winId) {
    return 'rastaman-chat-history';
  },

  _getHistory() {
    try {
      return JSON.parse(localStorage.getItem('rastaman-chat-history') || '[]');
    } catch { return []; }
  },

  _saveHistory(messages) {
    // Keep last 50 messages to avoid bloating localStorage
    const trimmed = messages.slice(-50);
    localStorage.setItem('rastaman-chat-history', JSON.stringify(trimmed));
  },

  _loadHistory(winId) {
    const messages = this._getHistory();
    const container = document.getElementById(`chat-msgs-${winId}`);
    if (!container) return;
    messages.forEach(msg => {
      this._appendMessage(winId, msg.role, msg.content, false);
    });
    this._scrollToBottom(winId);
  },

  _checkApiKey(winId) {
    const key = this._getApiKey();
    if (!key) {
      this._appendMessage(winId, 'system', 'Enter your Anthropic API key in Settings to use AI Chat', false);
    }
  },

  _appendMessage(winId, role, content, save = true) {
    const container = document.getElementById(`chat-msgs-${winId}`);
    if (!container) return;

    const div = document.createElement('div');
    if (role === 'system') {
      div.className = 'chat-message system-msg';
    } else {
      div.className = `chat-message ${role}`;
    }
    div.textContent = content;
    container.appendChild(div);
    this._scrollToBottom(winId);

    if (save && (role === 'user' || role === 'assistant')) {
      const history = this._getHistory();
      history.push({ role, content });
      this._saveHistory(history);
    }
  },

  _scrollToBottom(winId) {
    const container = document.getElementById(`chat-msgs-${winId}`);
    if (container) container.scrollTop = container.scrollHeight;
  },

  _showTyping(winId) {
    const container = document.getElementById(`chat-msgs-${winId}`);
    if (!container) return;
    const div = document.createElement('div');
    div.className = 'chat-typing';
    div.id = `chat-typing-${winId}`;
    div.innerHTML = '<span class="dots"><span>.</span><span>.</span><span>.</span></span>';
    container.appendChild(div);
    this._scrollToBottom(winId);
  },

  _hideTyping(winId) {
    const el = document.getElementById(`chat-typing-${winId}`);
    if (el) el.remove();
  },

  _setupHandlers(winId) {
    const input = document.getElementById(`chat-input-${winId}`);
    const sendBtn = document.getElementById(`chat-send-${winId}`);
    if (!input || !sendBtn) return;

    const send = () => {
      const text = input.value.trim();
      if (!text) return;

      const apiKey = this._getApiKey();
      if (!apiKey) {
        this._appendMessage(winId, 'system', 'Enter your Anthropic API key in Settings to use AI Chat', false);
        return;
      }

      input.value = '';
      input.style.height = 'auto';
      this._appendMessage(winId, 'user', text);
      this._sendToApi(winId, text, apiKey);
    };

    sendBtn.addEventListener('click', send);

    const onKey = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    };
    input.addEventListener('keydown', onKey);

    // Auto-resize textarea
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 100) + 'px';
    });

    this._listeners[winId] = { onKey, input };
  },

  async _sendToApi(winId, userMessage, apiKey) {
    const sendBtn = document.getElementById(`chat-send-${winId}`);
    const input = document.getElementById(`chat-input-${winId}`);
    if (sendBtn) sendBtn.disabled = true;
    if (input) input.disabled = true;

    this._showTyping(winId);

    // Build messages array from history (last 20 for context)
    const history = this._getHistory();
    const apiMessages = history.slice(-20).map(m => ({
      role: m.role,
      content: m.content
    }));

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          system: "You are RastaOS Assistant, an AI built into RastamanOS portfolio. You know about the portfolio owner's skills, projects, and experience. Be helpful and concise.",
          messages: apiMessages
        })
      });

      this._hideTyping(winId);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const errMsg = errData.error?.message || `API error: ${response.status}`;
        this._appendMessage(winId, 'system', `Error: ${errMsg}`, false);
      } else {
        const data = await response.json();
        const reply = data.content?.[0]?.text || 'No response received.';
        this._appendMessage(winId, 'assistant', reply);
      }
    } catch (err) {
      this._hideTyping(winId);
      this._appendMessage(winId, 'system', `Connection error: ${err.message}`, false);
    } finally {
      if (sendBtn) sendBtn.disabled = false;
      if (input) { input.disabled = false; input.focus(); }
    }
  },

  destroy(winId) {
    this._hideTyping(winId);
    delete this._listeners[winId];
  }
};
