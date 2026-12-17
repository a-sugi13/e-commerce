import api from './api';

export const itemGroupService = {
  async getAll() {
    const { data } = await api.get('/item-groups');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/item-groups', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/item-groups/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/item-groups/${id}`);
    return data;
  },
};

export const itemSubgroupService = {
  async getAll() {
    const { data } = await api.get('/item-subgroups');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/item-subgroups', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/item-subgroups/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/item-subgroups/${id}`);
    return data;
  },
};
