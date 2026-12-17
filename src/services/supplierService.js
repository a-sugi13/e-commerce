import api from './api';

export const supplierService = {
  async getAll() {
    const { data } = await api.get('/suppliers');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/suppliers', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/suppliers/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/suppliers/${id}`);
    return data;
  },
};
