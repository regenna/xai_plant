import { useState, useRef, useEffect } from 'react';
import client from '../../api/client';
import './GeminiChatbot.css';

const SUGGESTIONS = [
  'Đinh lăng có tác dụng gì?',
  'Cách dùng gừng trị cảm?',
  'Ngải cứu dùng để làm gì?',
  'Lá lốt chữa bệnh gì?',
];

export default function GeminiChatbot() {
  const [open, setOpen]           = useState(false);
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [available, setAvailable] = useState(null); // null=loading, true/false
  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);
  const sendMessageRef = useRef(null);

  // Kiểm tra server Gemini có sẵn không
  useEffect(() => {
    client.get('/api/gemini-chat/status')
      .then(r => setAvailable(r.data?.available ?? false))
      .catch(() => setAvailable(false));
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;

    const userMsg = { role: 'user', content: trimmed, id: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError('');

    // Phản hồi streaming từ server
    const assistantMsgId = Date.now() + 1;
    setMessages(prev => [...prev, { role: 'assistant', content: '', id: assistantMsgId, streaming: true }]);

    try {
      const response = await fetch(
        `${client.defaults.baseURL}/api/gemini-chat/stream`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(localStorage.getItem('token')
              ? { Authorization: `Bearer ${localStorage.getItem('token')}` }
              : {}),
          },
          body: JSON.stringify({ message: trimmed, session_id: sessionId }),
        }
      );

      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      const reader   = response.body.getReader();
      const decoder  = new TextDecoder();
      let   fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;
          try {
            const payload = JSON.parse(raw);
            // Lấy session_id từ event đầu tiên
            if (payload.session_id && !sessionId) {
              setSessionId(payload.session_id);
            }
            if (payload.token) {
              fullText += payload.token;
              setMessages(prev =>
                prev.map(m =>
                  m.id === assistantMsgId
                    ? { ...m, content: fullText }
                    : m
                )
              );
            }
            if (payload.done) break;
          } catch (_) {}
        }
      }

      // Kết thúc streaming
      setMessages(prev =>
        prev.map(m => m.id === assistantMsgId ? { ...m, streaming: false } : m)
      );

    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== assistantMsgId));
      setError('Lỗi: ' + (err.message || 'Không thể kết nối server'));
    } finally {
      setLoading(false);
    }
  };

  // Cập nhật ref cho sendMessage để dùng trong event listener
  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  // Lắng nghe sự kiện để mở chat từ bên ngoài
  useEffect(() => {
    const handleOpenChat = (event) => {
      setOpen(true);
      const plantName = event.detail?.plant;
      if (plantName && sendMessageRef.current) {
        sendMessageRef.current(`Cho tôi hỏi về cây ${plantName}`);
      }
    };
    window.addEventListener('open-gemini-chat', handleOpenChat);
    return () => window.removeEventListener('open-gemini-chat', handleOpenChat);
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setError('');
    setSessionId(null);
  };

  return (
    <>
      {/* FAB Button */}
      <button
        id="gemini-chatbot-fab"
        className={`gcb-fab ${open ? 'gcb-fab--open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label="Mở chatbot Thảo Dược AI"
        title="Chatbot Thảo Dược AI"
      >
        <span className="gcb-fab__icon">
          {open ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="10" r="1" fill="currentColor" />
              <circle cx="8"  cy="10" r="1" fill="currentColor" />
              <circle cx="16" cy="10" r="1" fill="currentColor" />
            </svg>
          )}
        </span>
        {!open && <span className="gcb-fab__pulse" />}
      </button>

      {/* Chat Window */}
      <div className={`gcb-window ${open ? 'gcb-window--visible' : ''}`} role="dialog" aria-label="Chatbot Thảo Dược AI">
        {/* Header */}
        <div className="gcb-header">
          <div className="gcb-header__left">
            <div className="gcb-avatar">🌿</div>
            <div>
              <div className="gcb-header__title">Thảo Dược AI</div>
              <div className="gcb-header__sub">
                {available === null ? 'Đang kết nối...' :
                 available ? 'Trợ lý cây thuốc • Gemini' :
                 '⚠️ Chưa cấu hình API Key'}
              </div>
            </div>
          </div>
          <div className="gcb-header__actions">
            {messages.length > 0 && (
              <button className="gcb-icon-btn" onClick={clearChat} title="Xóa cuộc trò chuyện">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                  <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
                </svg>
              </button>
            )}
            <button className="gcb-icon-btn" onClick={() => setOpen(false)} title="Đóng">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="gcb-body">
          {messages.length === 0 ? (
            <div className="gcb-empty">
              <div className="gcb-empty__icon">🌿</div>
              <p className="gcb-empty__title">Xin chào! Tôi là Thảo Dược AI</p>
              <p className="gcb-empty__sub">
                Tôi trả lời dựa trên dữ liệu cây thuốc thực tế trong hệ thống.<br />
                Hỏi tôi về công dụng, liều dùng, cách sử dụng cây thuốc.
              </p>
              <div className="gcb-suggestions">
                {SUGGESTIONS.map(s => (
                  <button key={s} className="gcb-suggestion" onClick={() => sendMessage(s)}>{s}</button>
                ))}
              </div>
            </div>
          ) : (
            messages.map(m => (
              <div key={m.id} className={`gcb-msg gcb-msg--${m.role}`}>
                {m.role === 'assistant' && <div className="gcb-msg__avatar">🌿</div>}
                <div className={`gcb-msg__bubble ${m.streaming ? 'gcb-msg__bubble--streaming' : ''}`}>
                  <MarkdownText text={m.content} />
                  {m.streaming && !m.content && <span className="gcb-cursor-blink" />}
                </div>
              </div>
            ))
          )}

          {error && <div className="gcb-error">{error}</div>}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer */}
        <div className="gcb-footer">
          <div className="gcb-input-wrap">
            <textarea
              ref={inputRef}
              id="gemini-chat-input"
              className="gcb-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nhập câu hỏi về cây thuốc..."
              rows={1}
              disabled={loading || !available}
              aria-label="Nhập câu hỏi"
            />
            <button
              id="gemini-chat-send"
              className="gcb-send-btn"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim() || !available}
              aria-label="Gửi tin nhắn"
            >
              {loading ? (
                <span className="gcb-send-spinner" />
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              )}
            </button>
          </div>
          <div className="gcb-powered">Dữ liệu từ Database • Powered by Google Gemini</div>
        </div>
      </div>
    </>
  );
}

/** Render markdown đơn giản: bold, bullet, newline */
function MarkdownText({ text }) {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <div className="gcb-md">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <br key={i} />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return <li key={i}>{renderInline(trimmed.slice(2))}</li>;
        }
        if (/^#{1,3}\s/.test(trimmed)) {
          return <strong key={i}>{renderInline(trimmed.replace(/^#{1,3}\s/, ''))}</strong>;
        }
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part
  );
}
