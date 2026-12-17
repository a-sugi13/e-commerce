import api from './api';

export const purchaseRequestService = {
  async getAll() {
    const { data } = await api.get('/purchase-requests');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/purchase-requests', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/purchase-requests/${id}`, payload);
    return data;
  },
  async updateStatus(id, status) {
    const { data } = await api.patch(`/purchase-requests/${id}/status`, { status });
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/purchase-requests/${id}`);
    return data;
  },
};
