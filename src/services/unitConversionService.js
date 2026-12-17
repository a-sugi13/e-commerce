import api from './api';

export const unitConversionService = {
  async getAll() {
    const { data } = await api.get('/unit-conversions');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/unit-conversions', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/unit-conversions/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/unit-conversions/${id}`);
    return data;
  },
};
