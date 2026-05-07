

import api from './axios';

export const datasetAPI = {
  upload: (file, name, dashboardId) => {
    const formData = new FormData();
    formData.append('file', file);
    if (name) formData.append('name', name);
    if (dashboardId) formData.append('dashboard_id', dashboardId);

    return api.post('/datasets/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getAll: (dashboardId) =>
    api.get('/datasets', { params: dashboardId ? { dashboard_id: dashboardId } : {} }),

  getOne: (id) =>
    api.get(`/datasets/${id}`),

  delete: (id) =>
    api.delete(`/datasets/${id}`),
};
