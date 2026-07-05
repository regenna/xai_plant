import client from './client';

export const authApi = {
  register: (data) => client.post('/api/auth/register', data),
  login:    (data) => client.post('/api/auth/login', data),
  getMe:    ()     => client.get('/api/auth/me'),
  updateMe: (data) => client.put('/api/auth/me', data),
};
