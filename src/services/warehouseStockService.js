import api from './api';

export const warehouseStockService = {
  async getAll(params = {}) {
    const { data } = await api.get('/warehouse-stocks', { params });
    return data;
  },
};
