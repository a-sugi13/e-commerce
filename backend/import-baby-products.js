import path from 'path';
import { fileURLToPath } from 'url';
import XLSX from 'xlsx';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

function makeCode(name, maxLen = 8) {
  return String(name || 'UMUM')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, maxLen) || 'UMUM';
}

async function main() {
  const excelPath = path.join(
    __dirname,
    '..',
    'Master_Barang_Perlengkapan_Nutrisi_Bayi_120Item.xlsx'
  );
  const wb = XLSX.readFile(excelPath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  const headerIdx = raw.findIndex((row) =>
    row.some((c) => String(c).trim().toLowerCase() === 'kode barang (sku)')
  );
  if (headerIdx === -1) throw new Error('Header "Kode Barang (SKU)" tidak ditemukan');

  const rows = XLSX.utils
    .sheet_to_json(ws, { range: headerIdx, defval: '' })
    .filter((r) => String(r['Kode Barang (SKU)'] || '').trim() !== '');

  console.log(`Membaca ${rows.length} produk dari ${path.basename(excelPath)}...`);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'e_commerce',
  });

  try {
    // Load existing groups, subgroups, units
    const [existingGroups] = await conn.query('SELECT id, code, name FROM item_groups');
    const groupMap = new Map(existingGroups.map((g) => [g.name.toLowerCase(), g]));

    const [existingSubs] = await conn.query('SELECT id, grshoup_id, code, name FROM item_subgroups');
    const subMap = new Map(existingSubs.map((s) => [`${s.group_id}:${s.name.toLowerCase()}`, s]));

    const [existingUnits] = await conn.query('SELECT id, code, name FROM units');
    const unitMap = new Map();
    for (const u of existingUnits) {
      unitMap.set(u.code.toLowerCase(), u);
      unitMap.set(u.name.toLowerCase(), u);
    }

    async function ensureGroup(name) {
      const key = name.toLowerCase();
      if (groupMap.has(key)) return groupMap.get(key);
      const code = makeCode(name, 8);
      const [res] = await conn.query(
        'INSERT INTO item_groups (code, name, description, status) VALUES (?, ?, ?, ?)',
        [code, name, `Kelompok ${name}`, 'Aktif']
      );
      const g = { id: res.insertId, code, name };
      groupMap.set(key, g);
      return g;
    }

    async function ensureSubgroup(group, name) {
      const key = `${group.id}:${name.toLowerCase()}`;
      if (subMap.has(key)) return subMap.get(key);
      let baseCode = `${group.code.slice(0, 4)}-${makeCode(name, 4)}`;
      let code = baseCode;
      let suffix = 1;
      while (existingSubs.some((s) => s.code === code)) {
        code = `${baseCode}${suffix++}`;
      }
      const [res] = await conn.query(
        'INSERT INTO item_subgroups (group_id, code, name, description, status) VALUES (?, ?, ?, ?, ?)',
        [group.id, code, name, `Sub Kelompok ${name}`, 'Aktif']
      );
      const sg = { id: res.insertId, group_id: group.id, code, name };
      existingSubs.push(sg);
      subMap.set(key, sg);
      return sg;
    }

    async function ensureUnit(rawUnit) {
      const label = String(rawUnit || 'PCS').trim();
      const key = label.toLowerCase();
      if (unitMap.has(key)) return unitMap.get(key);
      const code = makeCode(label, 8);
      if (unitMap.has(code.toLowerCase())) return unitMap.get(code.toLowerCase());
      const [res] = await conn.query(
        'INSERT INTO units (code, name, description, status) VALUES (?, ?, ?, ?)',
        [code, label, `Satuan ${label}`, 'Aktif']
      );
      const u = { id: res.insertId, code, name: label };
      unitMap.set(code.toLowerCase(), u);
      unitMap.set(key, u);
      return u;
    }

    let imported = 0;
    for (const r of rows) {
      const sku = String(r['Kode Barang (SKU)']).trim().toUpperCase();
      const barcode = String(r['Barcode EAN-13'] || '').trim() || null;
      const groupName = String(r['Kelompok Barang'] || 'Perlengkapan & Nutrisi Bayi').trim();
      const subName = String(r['Sub Kelompok Barang'] || 'Umum').trim();
      const name = String(r['Nama Barang'] || '').trim();
      const activeIngredient = String(r['Zat Aktif / Komposisi'] || '').trim() || null;
      const drugClass = String(r['Golongan Obat'] || 'Non-Obat').trim();
      const manufacturer = String(r['Pabrik / Principal'] || '').trim() || null;
      const buyUnitRaw = String(r['Satuan Beli'] || 'Box').trim();
      const sellUnitRaw = String(r['Satuan Jual'] || 'Pcs').trim();
      const conversionQty = Math.max(1, Number(r['Isi Konversi']) || 1);
      const buyPrice = Number(r['Harga Beli (Satuan Jual)']) || 0;
      const sellPrice = Number(r['Harga Jual (Satuan Jual)']) || Math.round(buyPrice * 1.15);
      const rackLocation = String(r['Lokasi Rak'] || '').trim() || null;
      const minStock = Math.max(0, Number(r['Stok Min']) || 5);
      const maxStock = Math.max(minStock * 8, 50);
      const initialStock = Math.max(minStock * 3, 15);
      const isPpn = String(r['Status PPN'] || 'Ya').trim().toLowerCase() === 'tidak' ? 0 : 1;

      const group = await ensureGroup(groupName);
      const subgroup = await ensureSubgroup(group, subName);
      const sellUnit = await ensureUnit(sellUnitRaw);
      const buyUnit = await ensureUnit(buyUnitRaw);

      const [existing] = await conn.query('SELECT id FROM products WHERE sku = ?', [sku]);
      let productId;
      if (existing.length > 0) {
        productId = existing[0].id;
        await conn.query(
          `UPDATE products SET
            barcode = ?, name = ?, active_ingredient = ?, drug_class = ?, manufacturer = ?,
            rack_location = ?, is_ppn = ?, category = ?, group_id = ?, subgroup_id = ?,
            unit_id = ?, purchase_unit_id = ?, conversion_qty = ?
           WHERE id = ?`,
          [
            barcode,
            name,
            activeIngredient,
            drugClass,
            manufacturer,
            rackLocation,
            isPpn,
            group.name,
            group.id,
            subgroup.id,
            sellUnit.id,
            buyUnit.id,
            conversionQty,
            productId,
          ]
        );
      } else {
        const [ins] = await conn.query(
          `INSERT INTO products
            (sku, barcode, name, active_ingredient, drug_class, manufacturer, rack_location, is_ppn,
             category, group_id, subgroup_id, unit_id, purchase_unit_id, conversion_qty)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            sku,
            barcode,
            name,
            activeIngredient,
            drugClass,
            manufacturer,
            rackLocation,
            isPpn,
            group.name,
            group.id,
            subgroup.id,
            sellUnit.id,
            buyUnit.id,
            conversionQty,
          ]
        );
        productId = ins.insertId;
      }

      await conn.query(
        `INSERT INTO productsdetail (product_id, buy_price, price, stock, min_stock, max_stock)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          buy_price = VALUES(buy_price),
          price = VALUES(price),
          min_stock = VALUES(min_stock),
          max_stock = VALUES(max_stock)`,
        [productId, buyPrice, sellPrice, initialStock, minStock, maxStock]
      );

      imported++;
    }

    const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM products');
    const [[{ totalSub }]] = await conn.query('SELECT COUNT(*) AS totalSub FROM item_subgroups');
    console.log(
      `Berhasil import/update ${imported} produk Perlengkapan & Nutrisi Bayi. Total produk di MySQL sekarang: ${total} (Total Sub Kelompok: ${totalSub})`
    );
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Import gagal:', err.message);
  process.exit(1);
});
