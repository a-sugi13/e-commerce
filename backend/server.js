import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db.js';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 8000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

function parseBase64Image(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return {
    mime: match[1],
    buffer: Buffer.from(match[2], 'base64'),
  };
}

function formatProductRow(req, row) {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const version = row.updated_at ? new Date(row.updated_at).getTime() : Date.now();
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.group_name || row.category,
    group_id: row.group_id || null,
    group_code: row.group_code || null,
    group_name: row.group_name || row.category || null,
    subgroup_id: row.subgroup_id || null,
    subgroup_code: row.subgroup_code || null,
    subgroup_name: row.subgroup_name || null,
    price: Number(row.price),
    stock: Number(row.stock),
    unit_id: row.unit_id || null,
    unit_code: row.unit_code || 'PCS',
    unit_name: row.unit_name || 'Pieces / Buah',
    image: row.has_blob
      ? `${baseUrl}/api/v1/products/${row.id}/image?v=${version}`
      : row.image || null,
  };
}

// Health check & test koneksi MySQL Laragon
app.get('/api/v1/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected (MySQL Laragon)' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// ==================== PRODUCTS ====================
const PRODUCT_SELECT = `
  SELECT p.id, p.sku, p.name, p.category, p.group_id, p.subgroup_id,
         g.code AS group_code, g.name AS group_name,
         sg.code AS subgroup_code, sg.name AS subgroup_name,
         p.price, p.stock, p.unit_id,
         u.code AS unit_code, u.name AS unit_name,
         p.image, (p.image_blob IS NOT NULL) AS has_blob, p.updated_at
  FROM products p
  LEFT JOIN item_groups g ON g.id = p.group_id
  LEFT JOIN item_subgroups sg ON sg.id = p.subgroup_id
  LEFT JOIN units u ON u.id = p.unit_id
`;

app.get('/api/v1/products', async (req, res) => {
  try {
    const [rows] = await pool.query(`${PRODUCT_SELECT} ORDER BY p.id DESC`);
    res.json(rows.map((row) => formatProductRow(req, row)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/v1/products/:id/image', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT image_blob, image_mime FROM products WHERE id = ?', [
      req.params.id,
    ]);
    if (!rows.length || !rows[0].image_blob) {
      return res.status(404).send('Image not found');
    }
    res.setHeader('Content-Type', rows[0].image_mime || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(rows[0].image_blob);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/products', async (req, res) => {
  const { sku, name, category, group_id, subgroup_id, price, stock, unit_id, image, image_base64 } =
    req.body;
  const parsed = parseBase64Image(image_base64);
  try {
    const [result] = await pool.query(
      'INSERT INTO products (sku, name, category, group_id, subgroup_id, price, stock, unit_id, image, image_blob, image_mime) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        sku,
        name,
        category || 'Umum',
        group_id ? Number(group_id) : null,
        subgroup_id ? Number(subgroup_id) : null,
        price,
        stock,
        unit_id ? Number(unit_id) : null,
        image || null,
        parsed ? parsed.buffer : null,
        parsed ? parsed.mime : null,
      ]
    );
    const [rows] = await pool.query(`${PRODUCT_SELECT} WHERE p.id = ?`, [result.insertId]);
    res.status(201).json(formatProductRow(req, rows[0]));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/products/:id', async (req, res) => {
  const { sku, name, category, group_id, subgroup_id, price, stock, unit_id, image, image_base64 } =
    req.body;
  const parsed = parseBase64Image(image_base64);
  try {
    if (parsed) {
      await pool.query(
        'UPDATE products SET sku = ?, name = ?, category = ?, group_id = ?, subgroup_id = ?, price = ?, stock = ?, unit_id = ?, image = ?, image_blob = ?, image_mime = ? WHERE id = ?',
        [
          sku,
          name,
          category || 'Umum',
          group_id ? Number(group_id) : null,
          subgroup_id ? Number(subgroup_id) : null,
          price,
          stock,
          unit_id ? Number(unit_id) : null,
          image || null,
          parsed.buffer,
          parsed.mime,
          req.params.id,
        ]
      );
    } else {
      await pool.query(
        'UPDATE products SET sku = ?, name = ?, category = ?, group_id = ?, subgroup_id = ?, price = ?, stock = ?, unit_id = ?, image = COALESCE(?, image) WHERE id = ?',
        [
          sku,
          name,
          category || 'Umum',
          group_id ? Number(group_id) : null,
          subgroup_id ? Number(subgroup_id) : null,
          price,
          stock,
          unit_id ? Number(unit_id) : null,
          image || null,
          req.params.id,
        ]
      );
    }
    const [rows] = await pool.query(`${PRODUCT_SELECT} WHERE p.id = ?`, [req.params.id]);
    res.json(formatProductRow(req, rows[0]));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/products/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ==================== CUSTOMERS ====================
app.get('/api/v1/customers', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM customers ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/customers', async (req, res) => {
  const { code, name, email, phone, city, segment } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO customers (code, name, email, phone, city, segment) VALUES (?, ?, ?, ?, ?, ?)',
      [code, name, email, phone || '-', city || '-', segment || 'Baru']
    );
    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/customers/:id', async (req, res) => {
  const { name, email, phone, city, segment } = req.body;
  try {
    await pool.query(
      'UPDATE customers SET name = ?, email = ?, phone = ?, city = ?, segment = ? WHERE id = ?',
      [name, email, phone || '-', city || '-', segment || 'Baru', req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/customers/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ==================== TRANSACTIONS ====================
app.get('/api/v1/transactions', async (_req, res) => {
  try {
    const [transactions] = await pool.query('SELECT * FROM transactions ORDER BY created_at DESC');
    const [items] = await pool.query('SELECT * FROM transaction_items');

    const itemsByTrx = items.reduce((acc, item) => {
      if (!acc[item.transaction_id]) acc[item.transaction_id] = [];
      acc[item.transaction_id].push({
        name: item.product_name,
        qty: item.qty,
        price: Number(item.price),
      });
      return acc;
    }, {});

    const result = transactions.map((trx) => {
      const lineItems = itemsByTrx[trx.id] || [];
      return {
        dbId: trx.id,
        id: trx.invoice_number,
        customer: trx.customer_name,
        date: trx.created_at,
        items: lineItems.reduce((sum, i) => sum + i.qty, 0),
        total: Number(trx.total),
        payment: trx.payment_method,
        status: trx.status,
        lineItems,
      };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.patch('/api/v1/transactions/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    await pool.query('UPDATE transactions SET status = ? WHERE invoice_number = ? OR id = ?', [
      status,
      req.params.id,
      req.params.id,
    ]);
    res.json({ updated: true, status });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/v1/transactions', async (req, res) => {
  const {
    invoice_number,
    customer_name,
    subtotal,
    discount_percent,
    discount_amount,
    tax_amount,
    total,
    payment_method,
    items,
  } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [trxResult] = await conn.query(
      `INSERT INTO transactions
        (invoice_number, customer_name, subtotal, discount_percent, discount_amount, tax_amount, total, payment_method, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Selesai')`,
      [
        invoice_number,
        customer_name || 'Pelanggan Umum',
        subtotal,
        discount_percent || 0,
        discount_amount || 0,
        tax_amount || 0,
        total,
        payment_method || 'QRIS',
      ]
    );

    const transactionId = trxResult.insertId;

    for (const item of items || []) {
      await conn.query(
        `INSERT INTO transaction_items (transaction_id, product_id, product_name, qty, price, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [transactionId, item.product_id || null, item.name, item.qty, item.price, item.qty * item.price]
      );

      if (item.product_id) {
        await conn.query('UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?', [
          item.qty,
          item.product_id,
        ]);
      }
    }

    await conn.commit();
    res.status(201).json({ id: transactionId, invoice_number });
  } catch (error) {
    await conn.rollback();
    res.status(400).json({ message: error.message });
  } finally {
    conn.release();
  }
});

// ==================== USERS ====================
app.get('/api/v1/users', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, last_login, created_at FROM users ORDER BY id DESC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/users', async (req, res) => {
  const { name, email, password, role, status } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Nama, email, dan password wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashPassword(password), role || 'Kasir', status || 'Aktif']
    );
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, last_login, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/users/:id', async (req, res) => {
  const { name, email, password, role, status } = req.body;
  try {
    if (password && password.trim()) {
      await pool.query(
        'UPDATE users SET name = ?, email = ?, password_hash = ?, role = ?, status = ? WHERE id = ?',
        [name, email, hashPassword(password.trim()), role || 'Kasir', status || 'Aktif', req.params.id]
      );
    } else {
      await pool.query('UPDATE users SET name = ?, email = ?, role = ?, status = ? WHERE id = ?', [
        name,
        email,
        role || 'Kasir',
        status || 'Aktif',
        req.params.id,
      ]);
    }
    const [rows] = await pool.query(
      'SELECT id, name, email, role, status, last_login, created_at FROM users WHERE id = ?',
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/users/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ==================== UNITS (SATUAN BARANG) ====================
app.get('/api/v1/units', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM units ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/units', async (req, res) => {
  const { code, name, description, status } = req.body;
  if (!code || !name) {
    return res.status(400).json({ message: 'Kode dan nama satuan wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO units (code, name, description, status) VALUES (?, ?, ?, ?)',
      [code.trim().toUpperCase(), name.trim(), description?.trim() || null, status || 'Aktif']
    );
    const [rows] = await pool.query('SELECT * FROM units WHERE id = ?', [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/units/:id', async (req, res) => {
  const { code, name, description, status } = req.body;
  try {
    await pool.query(
      'UPDATE units SET code = ?, name = ?, description = ?, status = ? WHERE id = ?',
      [
        code.trim().toUpperCase(),
        name.trim(),
        description?.trim() || null,
        status || 'Aktif',
        req.params.id,
      ]
    );
    const [rows] = await pool.query('SELECT * FROM units WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/units/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM units WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ==================== ITEM GROUPS (KELOMPOK BARANG) ====================
app.get('/api/v1/item-groups', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT g.*, COUNT(s.id) AS subgroup_count
       FROM item_groups g
       LEFT JOIN item_subgroups s ON s.group_id = g.id
       GROUP BY g.id
       ORDER BY g.id DESC`
    );
    res.json(rows.map((r) => ({ ...r, subgroup_count: Number(r.subgroup_count) })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/item-groups', async (req, res) => {
  const { code, name, description, status } = req.body;
  if (!code || !name) {
    return res.status(400).json({ message: 'Kode dan nama kelompok barang wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO item_groups (code, name, description, status) VALUES (?, ?, ?, ?)',
      [code.trim().toUpperCase(), name.trim(), description?.trim() || null, status || 'Aktif']
    );
    const [rows] = await pool.query('SELECT * FROM item_groups WHERE id = ?', [result.insertId]);
    return res.status(201).json({ ...rows[0], subgroup_count: 0 });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/item-groups/:id', async (req, res) => {
  const { code, name, description, status } = req.body;
  try {
    await pool.query(
      'UPDATE item_groups SET code = ?, name = ?, description = ?, status = ? WHERE id = ?',
      [
        code.trim().toUpperCase(),
        name.trim(),
        description?.trim() || null,
        status || 'Aktif',
        req.params.id,
      ]
    );
    const [rows] = await pool.query(
      `SELECT g.*, COUNT(s.id) AS subgroup_count
       FROM item_groups g
       LEFT JOIN item_subgroups s ON s.group_id = g.id
       WHERE g.id = ?
       GROUP BY g.id`,
      [req.params.id]
    );
    res.json({ ...rows[0], subgroup_count: Number(rows[0].subgroup_count) });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/item-groups/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM item_groups WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ==================== ITEM SUBGROUPS (SUB KELOMPOK BARANG) ====================
app.get('/api/v1/item-subgroups', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.*, g.code AS group_code, g.name AS group_name
       FROM item_subgroups s
       JOIN item_groups g ON g.id = s.group_id
       ORDER BY s.id DESC`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/item-subgroups', async (req, res) => {
  const { group_id, code, name, description, status } = req.body;
  if (!group_id || !code || !name) {
    return res.status(400).json({ message: 'Kelompok barang, kode, dan nama wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO item_subgroups (group_id, code, name, description, status) VALUES (?, ?, ?, ?, ?)',
      [
        Number(group_id),
        code.trim().toUpperCase(),
        name.trim(),
        description?.trim() || null,
        status || 'Aktif',
      ]
    );
    const [rows] = await pool.query(
      `SELECT s.*, g.code AS group_code, g.name AS group_name
       FROM item_subgroups s
       JOIN item_groups g ON g.id = s.group_id
       WHERE s.id = ?`,
      [result.insertId]
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/item-subgroups/:id', async (req, res) => {
  const { group_id, code, name, description, status } = req.body;
  try {
    await pool.query(
      'UPDATE item_subgroups SET group_id = ?, code = ?, name = ?, description = ?, status = ? WHERE id = ?',
      [
        Number(group_id),
        code.trim().toUpperCase(),
        name.trim(),
        description?.trim() || null,
        status || 'Aktif',
        req.params.id,
      ]
    );
    const [rows] = await pool.query(
      `SELECT s.*, g.code AS group_code, g.name AS group_name
       FROM item_subgroups s
       JOIN item_groups g ON g.id = s.group_id
       WHERE s.id = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/item-subgroups/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM item_subgroups WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ==================== UNIT CONVERSIONS (KONVERSI SATUAN) ====================
app.get('/api/v1/unit-conversions', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT uc.*,
              uf.code AS from_code, uf.name AS from_name,
              ut.code AS to_code, ut.name AS to_name
       FROM unit_conversions uc
       JOIN units uf ON uf.id = uc.from_unit_id
       JOIN units ut ON ut.id = uc.to_unit_id
       ORDER BY uc.id DESC`
    );
    res.json(rows.map((r) => ({ ...r, conversion_factor: Number(r.conversion_factor) })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/v1/unit-conversions', async (req, res) => {
  const { from_unit_id, to_unit_id, conversion_factor, notes, status } = req.body;
  if (!from_unit_id || !to_unit_id || !conversion_factor) {
    return res.status(400).json({ message: 'Satuan asal, satuan tujuan, dan faktor wajib diisi' });
  }
  if (Number(from_unit_id) === Number(to_unit_id)) {
    return res.status(400).json({ message: 'Satuan asal dan satuan tujuan tidak boleh sama' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO unit_conversions (from_unit_id, to_unit_id, conversion_factor, notes, status) VALUES (?, ?, ?, ?, ?)',
      [
        Number(from_unit_id),
        Number(to_unit_id),
        Number(conversion_factor),
        notes?.trim() || null,
        status || 'Aktif',
      ]
    );
    const [rows] = await pool.query(
      `SELECT uc.*,
              uf.code AS from_code, uf.name AS from_name,
              ut.code AS to_code, ut.name AS to_name
       FROM unit_conversions uc
       JOIN units uf ON uf.id = uc.from_unit_id
       JOIN units ut ON ut.id = uc.to_unit_id
       WHERE uc.id = ?`,
      [result.insertId]
    );
    return res.status(201).json({ ...rows[0], conversion_factor: Number(rows[0].conversion_factor) });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/unit-conversions/:id', async (req, res) => {
  const { from_unit_id, to_unit_id, conversion_factor, notes, status } = req.body;
  if (Number(from_unit_id) === Number(to_unit_id)) {
    return res.status(400).json({ message: 'Satuan asal dan satuan tujuan tidak boleh sama' });
  }
  try {
    await pool.query(
      'UPDATE unit_conversions SET from_unit_id = ?, to_unit_id = ?, conversion_factor = ?, notes = ?, status = ? WHERE id = ?',
      [
        Number(from_unit_id),
        Number(to_unit_id),
        Number(conversion_factor),
        notes?.trim() || null,
        status || 'Aktif',
        req.params.id,
      ]
    );
    const [rows] = await pool.query(
      `SELECT uc.*,
              uf.code AS from_code, uf.name AS from_name,
              ut.code AS to_code, ut.name AS to_name
       FROM unit_conversions uc
       JOIN units uf ON uf.id = uc.from_unit_id
       JOIN units ut ON ut.id = uc.to_unit_id
       WHERE uc.id = ?`,
      [req.params.id]
    );
    return res.json({ ...rows[0], conversion_factor: Number(rows[0].conversion_factor) });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

app.delete('/api/v1/unit-conversions/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM unit_conversions WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend API berjalan di http://localhost:${PORT}`);
});
