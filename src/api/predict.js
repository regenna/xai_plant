import client from './client';

export const predictApi = {
  // Nhận diện ảnh bằng 1 model
  predict: (formData, modelId) => {
    const params = modelId ? { model_id: modelId } : {};
    return client.post('/api/predict', formData, {
      params,
    });
  },

  // So sánh nhiều model cùng 1 ảnh
  compare: (formData, modelIds) => {
    const params = modelIds?.length ? { model_ids: modelIds.join(',') } : {};
    return client.post('/api/predict/compare', formData, {
      params,
    });
  },

  // Sinh Grad-CAM
  gradcam: (formData, targetClass, modelId) => {
    const params = {};
    if (targetClass != null) params.target_class = targetClass;
    if (modelId) params.model_id = modelId;
    return client.post('/api/xai/gradcam', formData, {
      params,
    });
  },

  // Danh sách model + thông số
  getModels: () => client.get('/api/predict/models'),

  // Trạng thái model
  getStatus: () => client.get('/api/predict/status'),
};
