import client from './client';

export const knowledgeApi = {
  search:    (q, mode = 'name', skip = 0, limit = 10) => client.get('/api/knowledge/search', { params: { q, mode, skip, limit } }),
  getAll:    (skip = 0, limit = 10) => client.get('/api/knowledge/plants', { params: { skip, limit } }),
  plant:     (name)    => client.get(`/api/knowledge/plant/${encodeURIComponent(name)}`),
  getStatus: ()        => client.get('/api/knowledge/status'),
};

export const userApi = {
  getHistory:    (limit = 50) => client.get('/api/user/history', { params: { limit } }),
  getDatasets:   ()           => client.get('/api/user/datasets'),
  uploadDataset: (formData)   => client.post('/api/user/datasets', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deleteDataset: (id)         => client.delete(`/api/user/datasets/${id}`),
};
