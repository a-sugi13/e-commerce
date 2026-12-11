import api from './api';

export const transactionService = {
  async getAll() {
    const { data } = await api.get('/transactions');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/transactions', payload);
    return data;
  },
  async updateStatus(id, status) {
    const { data } = await api.patch(`/transactions/${id}/status`, { status });
    return data;
  },
};
