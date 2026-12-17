import api from './api';

export const productService = {
  async getAll() {
    const { data } = await api.get('/products');
    return data.map((p) => ({
      ...p,
      price: Number(p.price),
      stock: Number(p.stock),
    }));
  },
  async create(payload) {
    const { data } = await api.post('/products', payload);
    return { ...data, price: Number(data.price), stock: Number(data.stock) };
  },
  async update(id, payload) {
    const { data } = await api.put(`/products/${id}`, payload);
    return { ...data, price: Number(data.price), stock: Number(data.stock) };
  },
  async updateStockLimits(id, payload) {
    const { data } = await api.put(`/products/${id}/stock-limits`, payload);
    return { ...data, price: Number(data.price), stock: Number(data.stock) };
  },
  async remove(id) {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },
};
