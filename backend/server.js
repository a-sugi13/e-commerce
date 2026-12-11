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
    category: row.category,
    price: Number(row.price),
    stock: Number(row.stock),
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
app.get('/api/v1/products', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, sku, name, category, price, stock, image, (image_blob IS NOT NULL) AS has_blob, updated_at FROM products ORDER BY id DESC'
    );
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
  const { sku, name, category, price, stock, image, image_base64 } = req.body;
  const parsed = parseBase64Image(image_base64);
  try {
    const [result] = await pool.query(
      'INSERT INTO products (sku, name, category, price, stock, image, image_blob, image_mime) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        sku,
        name,
        category,
        price,
        stock,
        image || null,
        parsed ? parsed.buffer : null,
        parsed ? parsed.mime : null,
      ]
    );
    const [rows] = await pool.query(
      'SELECT id, sku, name, category, price, stock, image, (image_blob IS NOT NULL) AS has_blob, updated_at FROM products WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(formatProductRow(req, rows[0]));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/v1/products/:id', async (req, res) => {
  const { sku, name, category, price, stock, image, image_base64 } = req.body;
  const parsed = parseBase64Image(image_base64);
  try {
    if (parsed) {
      await pool.query(
        'UPDATE products SET sku = ?, name = ?, category = ?, price = ?, stock = ?, image = ?, image_blob = ?, image_mime = ? WHERE id = ?',
        [sku, name, category, price, stock, image || null, parsed.buffer, parsed.mime, req.params.id]
      );
    } else {
      await pool.query(
        'UPDATE products SET sku = ?, name = ?, category = ?, price = ?, stock = ?, image = COALESCE(?, image) WHERE id = ?',
        [sku, name, category, price, stock, image || null, req.params.id]
      );
    }
    const [rows] = await pool.query(
      'SELECT id, sku, name, category, price, stock, image, (image_blob IS NOT NULL) AS has_blob, updated_at FROM products WHERE id = ?',
      [req.params.id]
    );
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

app.listen(PORT, () => {
  console.log(`Backend API berjalan di http://localhost:${PORT}`);
});
