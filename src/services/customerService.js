import api from './api';

function normalizeCustomer(c) {
  return {
    id: c.id,
    code: c.code,
    name: c.name,
    email: c.email,
    phone: c.phone || '-',
    city: c.city || '-',
    segment: c.segment || 'Baru',
    totalOrders: Number(c.total_orders ?? 0),
    totalSpent: Number(c.total_spent ?? 0),
    lastOrder: c.last_order || null,
  };
}

export const customerService = {
  async getAll() {
    const { data } = await api.get('/customers');
    return data.map(normalizeCustomer);
  },
  async create(payload) {
    const { data } = await api.post('/customers', payload);
    return normalizeCustomer(data);
  },
  async update(id, payload) {
    const { data } = await api.put(`/customers/${id}`, payload);
    return normalizeCustomer(data);
  },
  async remove(id) {
    const { data } = await api.delete(`/customers/${id}`);
    return data;
  },
};
