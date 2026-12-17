import api from './api';

export const unitService = {
  async getAll() {
    const { data } = await api.get('/units');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/units', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/units/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/units/${id}`);
    return data;
  },
};
