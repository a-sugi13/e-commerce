import path from 'path';
import { fileURLToPath } from 'url';
import XLSX from 'xlsx';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const EXCEL_FILES = [
  {
    file: 'Master_Barang_Apotek_Lengkap_200Plus.xlsx',
    note: 'Import Master Barang Apotek Lengkap',
  },
  {
    file: 'Master_Barang_Perlengkapan_Nutrisi_Bayi_120Item.xlsx',
    note: 'Import Master Perlengkapan & Nutrisi Bayi',
  },
];

const PERIOD_START = '2026-01-01';

function pickNumber(row, candidates) {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== '' && !Number.isNaN(Number(row[key]))) {
      return Number(row[key]);
    }
  }
  return 0;
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'e_commerce',
  });

  try {
    const [products] = await conn.query('SELECT id, sku FROM products');
    const productBySku = new Map(products.map((p) => [String(p.sku).trim().toUpperCase(), p.id]));

    let totalInserted = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;

    for (const entry of EXCEL_FILES) {
      const excelPath = path.join(__dirname, '..', entry.file);
      const wb = XLSX.readFile(excelPath);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const headerIdx = raw.findIndex((row) =>
        row.some((c) => String(c).trim().toLowerCase() === 'kode barang (sku)')
      );
      if (headerIdx === -1) {
        console.warn(`Header "Kode Barang (SKU)" tidak ditemukan di ${entry.file}`);
        continue;
      }

      const rows = XLSX.utils
        .sheet_to_json(ws, { range: headerIdx, defval: '' })
        .filter((r) => String(r['Kode Barang (SKU)'] || '').trim() !== '');

      let fileInserted = 0;
      let fileUpdated = 0;
      let fileSkipped = 0;

      for (const r of rows) {
        const sku = String(r['Kode Barang (SKU)']).trim().toUpperCase();
        const productId = productBySku.get(sku);
        if (!productId) {
          fileSkipped += 1;
          continue;
        }

        const buyPrice = pickNumber(r, [
          'Harga Beli (Satuan Jual)',
          'Harga Beli',
          'HPP',
          'HNA',
        ]);
        const sellPrice =
          pickNumber(r, ['Harga Jual (Satuan Jual)', 'Harga Jual', 'Harga']) ||
          Math.round(buyPrice * 1.15);

        const [existing] = await conn.query(
          'SELECT id FROM product_price_periods WHERE product_id = ? AND period_start = ? LIMIT 1',
          [productId, PERIOD_START]
        );

        if (existing.length > 0) {
          await conn.query(
            `UPDATE product_price_periods
             SET buy_price = ?, sell_price = ?, notes = ?, is_active = 1
             WHERE id = ?`,
            [buyPrice, sellPrice, entry.note, existing[0].id]
          );
          fileUpdated += 1;
        } else {
          await conn.query(
            `INSERT INTO product_price_periods
              (product_id, period_start, period_end, buy_price, sell_price, notes, is_active)
             VALUES (?, ?, NULL, ?, ?, ?, 1)`,
            [productId, PERIOD_START, buyPrice, sellPrice, entry.note]
          );
          fileInserted += 1;
        }

        await conn.query(
          `INSERT INTO productsdetail (product_id, buy_price, price)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE buy_price = VALUES(buy_price), price = VALUES(price)`,
          [productId, buyPrice, sellPrice]
        );
      }

      console.log(
        `${entry.file}: ${rows.length} baris -> ${fileInserted} ditambahkan, ${fileUpdated} diperbarui, ${fileSkipped} dilewati (SKU tidak ada di DB)`
      );
      totalInserted += fileInserted;
      totalUpdated += fileUpdated;
      totalSkipped += fileSkipped;
    }

    console.log(
      `SELESAI! Total: ${totalInserted} ditambahkan, ${totalUpdated} diperbarui, ${totalSkipped} dilewati.`
    );
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Import gagal:', err.message);
  process.exit(1);
});
