

import api from './axios';

export const dashboardAPI = {
  getAll: () =>
    api.get('/dashboards'),

  getOne: (id) =>
    api.get(`/dashboards/${id}`),

  create: (title, description) =>
    api.post('/dashboards', { title, description }),

  update: (id, data) =>
    api.put(`/dashboards/${id}`, data),

  delete: (id) =>
    api.delete(`/dashboards/${id}`),

  getCollaborators: (id) =>
    api.get(`/dashboards/${id}/collaborators`),

  addCollaborator: (id, email, role) =>
    api.post(`/dashboards/${id}/collaborators`, { email, role }),

  removeCollaborator: (id, userId) =>
    api.delete(`/dashboards/${id}/collaborators/${userId}`),

  getVersions: (id) =>
    api.get(`/dashboards/${id}/versions`),

  saveVersion: (id, name) =>
    api.post(`/dashboards/${id}/versions`, { name }),

  restoreVersion: (id, versionId) =>
    api.post(`/dashboards/${id}/versions/${versionId}/restore`),
};
