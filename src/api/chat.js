import client from './client';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const chatApi = {
  send:           (data)      => client.post('/api/gemini-chat', data),
  getSessions:    ()          => client.get('/api/gemini-chat/sessions'),
  getMessages:    (sessionId) => client.get(`/api/gemini-chat/sessions/${sessionId}/messages`),
  deleteSession:  (sessionId) => client.delete(`/api/gemini-chat/sessions/${sessionId}`),
  getStatus:      ()          => client.get('/api/gemini-chat/status'),

  /**
   * Streaming chat: gọi /api/gemini-chat/stream và đọc SSE token từng chữ.
   * @param {object} data  - { message, session_id }
   * @param {function} onToken - callback(token: string)
   * @returns {Promise<{session_id: number}>}
   */
  sendStream: async (data, onToken) => {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}/api/gemini-chat/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (!response.body) throw new Error('Streaming is not supported by this browser');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let sessionId = null;
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE lines: "data: {...}\n\n"
      const parts = buffer.split('\n\n');
      buffer = parts.pop(); // giữ phần dở dang

      for (const part of parts) {
        const line = part.replace(/^data:\s*/, '').trim();
        if (!line) continue;
        try {
          const payload = JSON.parse(line);
          if (payload.session_id) sessionId = payload.session_id;
          if (payload.token) onToken(payload.token);
        } catch (e) { /* ignore */ }
      }
    }

    const tail = decoder.decode();
    if (tail) {
      buffer += tail;
      const parts = buffer.split('\n\n');
      for (const part of parts) {
        const line = part.replace(/^data:\s*/, '').trim();
        if (!line) continue;
        try {
          const payload = JSON.parse(line);
          if (payload.session_id) sessionId = payload.session_id;
          if (payload.token) onToken(payload.token);
        } catch (e) { /* ignore */ }
      }
    }
    return { session_id: sessionId };
  },
};
