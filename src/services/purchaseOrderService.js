import api from './api';

export const purchaseOrderService = {
  async getAll() {
    const { data } = await api.get('/purchase-orders');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/purchase-orders', payload);
    return data;
  },
  async updateStatus(id, status) {
    const { data } = await api.patch(`/purchase-orders/${id}/status`, { status });
    return data;
  },
};
