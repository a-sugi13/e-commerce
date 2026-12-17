import api from './api';

function normalizeCustomer(c) {
  return {
    id: c.id,
    code: c.code,
    member_code: c.member_code || null,
    name: c.name,
    email: c.email || '-',
    phone: c.phone || '-',
    address: c.address || null,
    city: c.city || '-',
    segment: c.segment || 'Baru',
    verification_status: c.verification_status || 'Verified',
    verified_at: c.verified_at || null,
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
