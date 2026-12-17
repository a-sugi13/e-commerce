import api from './api';

export const poReturnService = {
  async getAll() {
    const { data } = await api.get('/po-returns');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/po-returns', payload);
    return data;
  },
};
