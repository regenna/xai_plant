import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
import { Bot, MessageSquare, Plus, Send, Trash2, Wifi, WifiOff } from 'lucide-react';
import { chatApi } from '../api/chat';
import useAuthStore from '../store/useAuthStore';

const SUGGESTIONS = [
  'Đinh lăng có tác dụng gì?',
  'Cách dùng gừng trị cảm?',
  'Ngải cứu dùng để làm gì?',
];

export default function Chatbot() {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const plantContext = searchParams.get('plant') || '';
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [llmAvail, setLlmAvail] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    chatApi.getStatus()
      .then((r) => setLlmAvail(r.data.llm_available))
      .catch(() => setLlmAvail(false));
  }, []);

  useEffect(() => {
    if (!user) {
      setSessions([]);
      return;
    }
    chatApi.getSessions().then((r) => setSessions(r.data)).catch(() => {});
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const refreshSessions = () => {
    if (user) chatApi.getSessions().then((r) => setSessions(r.data)).catch(() => {});
  };

  const updateLastAssistant = (updater) => {
    setMessages((prev) => {
      const updated = [...prev];
      const last = updated[updated.length - 1];
      if (last && last.role === 'assistant') {
        updated[updated.length - 1] = updater(last);
      }
      return updated;
    });
  };

  const loadSession = async (id) => {
    setActiveSession(id);
    const res = await chatApi.getMessages(id);
    setMessages(res.data);
  };

  const newChat = () => {
    setActiveSession(null);
    setMessages([]);
  };

  const deleteSession = async (id, e) => {
    e.stopPropagation();
    await chatApi.deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSession === id) newChat();
    toast.success('Da xoa phien chat');
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || sending) return;

    const payload = {
      message: text,
      session_id: activeSession,
      plant_context: plantContext || null,
    };

    setInput('');
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: text, created_at: new Date().toISOString() },
      { role: 'assistant', content: '', created_at: new Date().toISOString() },
    ]);

    try {
      let receivedToken = false;
      const result = await chatApi.sendStream(payload, (token) => {
        receivedToken = true;
        updateLastAssistant((last) => ({ ...last, content: last.content + token }));
      });

      if (!receivedToken) throw new Error('No response from stream');

      if (result?.session_id && !activeSession) {
        setActiveSession(result.session_id);
        refreshSessions();
      }
    } catch (streamErr) {
      try {
        const res = await chatApi.send(payload);
        updateLastAssistant((last) => ({
          ...last,
          content: res.data.reply,
          created_at: new Date().toISOString(),
        }));
        if (res.data.session_id && !activeSession) {
          setActiveSession(res.data.session_id);
          refreshSessions();
        }
      } catch (fallbackErr) {
        toast.error(
          'Gui tin nhan that bai: ' +
          (fallbackErr.response?.data?.detail || fallbackErr.message || streamErr.message || '')
        );
        setMessages((prev) => prev.filter((m, i) => !(i === prev.length - 1 && m.role === 'assistant' && !m.content)));
      }
    } finally {
      setSending(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const lastMessage = messages[messages.length - 1];
  const showTyping = sending && (
    !lastMessage ||
    lastMessage.role !== 'assistant' ||
    !lastMessage.content
  );

  return (
    <div className="page-wrapper" style={{ display: 'flex', height: '100vh', overflow: 'hidden', paddingBottom: 0 }}>
      {user && (
        <aside className="chat-sidebar">
          <div className="chat-sidebar-header">
            <span className="font-semibold">Lịch sử chat</span>
            <button className="btn btn-primary btn-sm" onClick={newChat}><Plus size={14} /> Mới</button>
          </div>
          <div className="chat-sessions">
            {sessions.length === 0 && <p className="text-sm text-muted" style={{ padding: '12px 16px' }}>Chưa có phiên chat nào</p>}
            {sessions.map((s) => (
              <div key={s.id} className={`chat-session-item ${activeSession === s.id ? 'active' : ''}`} onClick={() => loadSession(s.id)}>
                <MessageSquare size={14} style={{ flexShrink: 0 }} />
                <span className="session-title">{s.title || `Phiên #${s.id}`}</span>
                <button className="session-delete" onClick={(e) => deleteSession(s.id, e)}><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </aside>
      )}

      <div className="chat-main">
        <div className="chat-topbar">
          <div className="flex items-center gap-2">
            <Bot size={18} style={{ color: 'var(--primary)' }} />
            <span className="font-semibold">Chatbot Thảo Dược AI</span>
          </div>
          <div className={`flex items-center gap-1 text-sm ${llmAvail ? 'text-primary' : 'text-muted'}`}>
            {llmAvail ? <Wifi size={14} /> : <WifiOff size={14} />}
            {llmAvail ? 'AI Đã kết nối' : 'Chế độ Demo'}
          </div>
        </div>

        {plantContext && (
          <div className="chat-context">
            Đang hỏi về: <strong>{plantContext}</strong>
          </div>
        )}

        <div className="chat-messages">
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 24px' }}>
              <Bot size={56} style={{ color: 'var(--primary-pale)', margin: '0 auto 16px' }} />
              <h3 style={{ marginBottom: 8 }}>Xin chào! Tôi là Trợ lý Thảo Dược AI</h3>
              <p className="text-muted text-sm">Hãy đặt câu hỏi về cây thuốc, công dụng hoặc cách dùng bằng tiếng Việt</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 20 }}>
                {SUGGESTIONS.map((q) => (
                  <button key={q} className="btn btn-outline btn-sm" onClick={() => setInput(q)}>{q}</button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => {
            if (m.role === 'assistant' && !m.content) return null;
            return (
              <div key={i} className={`chat-bubble-wrap ${m.role}`}>
                {m.role === 'assistant' && <div className="chat-avatar"><Bot size={16} /></div>}
                <div className={`chat-bubble ${m.role}`}>
                  <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{m.content}</div>
                  <div className="chat-time">
                    {new Date(m.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })}

          {showTyping && (
            <div className="chat-bubble-wrap assistant">
              <div className="chat-avatar"><Bot size={16} /></div>
              <div className="chat-bubble assistant typing"><span /><span /><span /></div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-area">
          <div className="chat-input-wrap">
            <textarea
              className="chat-input"
              rows={1}
              placeholder="Nhập câu hỏi của bạn về cây thuốc..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
            />
            <button className="btn btn-primary chat-send" onClick={sendMessage} disabled={!input.trim() || sending}>
              {sending ? <span className="spinner spinner-sm" /> : <Send size={18} />}
            </button>
          </div>
          <p className="text-xs text-muted" style={{ textAlign: 'center', marginTop: 6 }}>
            Nhấn Enter để gửi, Shift+Enter để xuống dòng
          </p>
        </div>
      </div>

      <style>{`
        .chat-sidebar { width: 260px; border-right: 1px solid var(--border); background: var(--surface); display: flex; flex-direction: column; flex-shrink: 0; height: calc(100vh - var(--navbar-h)); position: sticky; top: var(--navbar-h); }
        .chat-sidebar-header { display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid var(--border); }
        .chat-sessions { flex: 1; overflow-y: auto; padding: 8px; }
        .chat-session-item { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; color: var(--text-muted); transition: all var(--transition); }
        .chat-session-item:hover { background: var(--surface-2); color: var(--text); }
        .chat-session-item.active { background: var(--primary-pale); color: var(--primary-dark); }
        .session-title { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .session-delete { opacity: 0; color: var(--danger); padding: 2px; transition: opacity var(--transition); }
        .chat-session-item:hover .session-delete { opacity: 1; }

        .chat-main { flex: 1; display: flex; flex-direction: column; height: calc(100vh - var(--navbar-h)); }
        .chat-topbar { display: flex; align-items: center; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid var(--border); background: var(--surface); }
        .chat-context { padding: 10px 24px; border-bottom: 1px solid var(--border); background: var(--primary-pale); color: var(--primary-dark); font-size: 14px; }
        .chat-messages { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 16px; }

        .chat-bubble-wrap { display: flex; align-items: flex-end; gap: 10px; }
        .chat-bubble-wrap.user { flex-direction: row-reverse; }
        .chat-avatar { width: 32px; height: 32px; background: var(--primary-pale); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }
        .chat-bubble { max-width: 70%; padding: 12px 16px; border-radius: 16px; font-size: 15px; overflow-wrap: anywhere; }
        .chat-bubble.user { background: var(--primary); color: #fff; border-bottom-right-radius: 4px; }
        .chat-bubble.assistant { background: var(--surface); border: 1px solid var(--border); border-bottom-left-radius: 4px; }
        .chat-time { font-size: 11px; opacity: 0.6; margin-top: 4px; text-align: right; }

        .typing { display: flex; gap: 4px; align-items: center; padding: 14px 20px; }
        .typing span { width: 7px; height: 7px; background: var(--text-light); border-radius: 50%; animation: bounce 1.2s infinite; }
        .typing span:nth-child(2) { animation-delay: 0.2s; }
        .typing span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }

        .chat-input-area { padding: 16px 24px; border-top: 1px solid var(--border); background: var(--surface); }
        .chat-input-wrap { display: flex; gap: 12px; align-items: flex-end; }
        .chat-input { flex: 1; padding: 12px 16px; border: 1.5px solid var(--border); border-radius: 12px; font-size: 15px; resize: none; max-height: 120px; outline: none; transition: border-color var(--transition); line-height: 1.5; }
        .chat-input:focus { border-color: var(--border-focus); }
        .chat-send { padding: 12px 16px; border-radius: 12px; flex-shrink: 0; }

        @media (max-width: 768px) {
          .chat-sidebar { display: none; }
          .chat-bubble { max-width: 86%; }
          .chat-topbar { padding: 12px 16px; }
          .chat-messages { padding: 16px; }
          .chat-input-area { padding: 12px 16px; }
        }
      `}</style>
    </div>
  );
}
