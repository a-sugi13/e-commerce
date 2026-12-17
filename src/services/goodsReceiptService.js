import api from './api';

export const goodsReceiptService = {
  async getAll() {
    const { data } = await api.get('/goods-receipts');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/goods-receipts', payload);
    return data;
  },
};
