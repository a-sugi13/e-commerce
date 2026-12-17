import api from './api';

export const productPriceService = {
  async getAll(params = {}) {
    const { data } = await api.get('/product-prices', { params });
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/product-prices', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/product-prices/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/product-prices/${id}`);
    return data;
  },
};
