import api from './api';

export const stockMutationService = {
  async getAll(type) {
    const { data } = await api.get('/stock-mutations', {
      params: type ? { type } : undefined,
    });
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/stock-mutations', payload);
    return data;
  },
};
