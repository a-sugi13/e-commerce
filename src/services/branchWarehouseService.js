import api from './api';

export const branchService = {
  async getAll() {
    const { data } = await api.get('/branches');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/branches', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/branches/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/branches/${id}`);
    return data;
  },
};

export const warehouseService = {
  async getAll() {
    const { data } = await api.get('/warehouses');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/warehouses', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/warehouses/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/warehouses/${id}`);
    return data;
  },
};
