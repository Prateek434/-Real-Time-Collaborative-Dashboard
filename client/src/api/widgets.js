

import api from './axios';

export const widgetAPI = {

  getAll: (dashboardId) =>
    api.get(`/dashboards/${dashboardId}/widgets`),

  create: (dashboardId, widgetData) =>
    api.post(`/dashboards/${dashboardId}/widgets`, widgetData),

  update: (widgetId, data) =>
    api.put(`/widgets/${widgetId}`, data),

  delete: (widgetId) =>
    api.delete(`/widgets/${widgetId}`),

  saveLayout: (dashboardId, widgets) =>
    api.put(`/dashboards/${dashboardId}/layout`, { widgets }),

  syncDashboard: (dashboardId, widgets) =>
    api.put(`/dashboards/${dashboardId}/widgets/sync`, { widgets }),
};
