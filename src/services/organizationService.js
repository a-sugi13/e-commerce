import api from './api';

export const organizationService = {
  async getAll() {
    const { data } = await api.get('/organizations');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/organizations', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/organizations/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/organizations/${id}`);
    return data;
  },
};
