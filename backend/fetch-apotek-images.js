import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// Curated real Unsplash photography for pharmacy, medicine, alkes, vitamins, herbal, skincare & baby care
const PHOTO_POOLS = {
  tablets: [
    'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1550572017-edd951aa8f72?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=80',
  ],
  syrup: [
    'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&w=400&q=80',
  ],
  topical: [
    'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=400&q=80',
  ],
  vitamin: [
    'https://images.unsplash.com/photo-1577401239170-897942555fb3?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1550572017-4fcdbb59cc32?auto=format&fit=crop&w=400&q=80',
  ],
  herbal: [
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=400&q=80',
  ],
  alkes_diag: [
    'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80',
  ],
  alkes_p3k: [
    'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=400&q=80',
  ],
  skincare: [
    'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=400&q=80',
  ],
  baby: [
    'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&w=400&q=80',
  ],
  aroma: [
    'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1595475207225-428b62bda831?auto=format&fit=crop&w=400&q=80',
  ],
};

function pickPoolKey(product) {
  const name = `${product.name || ''} ${product.subgroup_name || ''} ${product.group_name || ''}`.toLowerCase();
  if (/sirup|syrup|suspensi|drop|tetes|larutan|obat mata|tht/.test(name)) return 'syrup';
  if (/salep|krim|cream|gel|topikal|lotion|bedak|ointment/.test(name)) return 'topical';
  if (/minyak angin|aromaterapi|inhaler|balsem|kayu putih|telon/.test(name)) return 'aroma';
  if (/bayi|susu|diabetasol|nutrisi|pediasure|lactogen/.test(name)) return 'baby';
  if (/jerawat|kulit|kosmetik|sabun|facial|sunscreen|personal care/.test(name)) return 'skincare';
  if (/jamu|herbal|fitofarmaka|oht|tolak angin|antangin|temulawak|jahe/.test(name)) return 'herbal';
  if (/vitamin|suplemen|multivitamin|imboost|enervon|blackmores|zinc|omega/.test(name)) return 'vitamin';
  if (/tensi|termometer|oximeter|glukometer|diagnostik|cek|stetoskop|nebulizer/.test(name)) return 'alkes_diag';
  if (/luka|p3k|plester|kasa|perban|alkohol|betadine|masker|sarung tangan|apd|spuit|jarum|alat kesehatan/.test(name)) return 'alkes_p3k';
  return 'tablets';
}

async function downloadImage(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const buf = Buffer.from(await res.arrayBuffer());
  return { buffer: buf, mime: contentType.split(';')[0] };
}

async function main() {
  console.log('Mengunduh gambar produk apotek dari internet (Unsplash)...');
  const cache = {};
  for (const [key, urls] of Object.entries(PHOTO_POOLS)) {
    cache[key] = [];
    for (const url of urls) {
      try {
        const img = await downloadImage(url);
        cache[key].push({ url, ...img });
      } catch (err) {
        console.warn(`Skip ${url}: ${err.message}`);
      }
    }
    console.log(`  Pool "${key}": ${cache[key].length} gambar siap`);
  }

  const fallback = cache.tablets[0] || Object.values(cache).flat()[0];
  if (!fallback) throw new Error('Tidak ada gambar yang berhasil diunduh');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'e_commerce',
  });

  try {
    const [products] = await conn.query(
      `SELECT p.id, p.sku, p.name, g.name AS group_name, sg.name AS subgroup_name
       FROM products p
       LEFT JOIN item_groups g ON g.id = p.group_id
       LEFT JOIN item_subgroups sg ON sg.id = p.subgroup_id
       WHERE p.image_blob IS NULL
       ORDER BY p.id ASC`
    );

    console.log(`Mengupdate ${products.length} produk yang belum memiliki gambar...`);
    let updated = 0;
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const poolKey = pickPoolKey(p);
      const pool = cache[poolKey]?.length ? cache[poolKey] : [fallback];
      const chosen = pool[i % pool.length];

      await conn.query(
        'UPDATE products SET image = ?, image_blob = ?, image_mime = ? WHERE id = ?',
        [chosen.url, chosen.buffer, chosen.mime, p.id]
      );
      updated++;
    }

    const [[stats]] = await conn.query(
      'SELECT COUNT(*) AS total, SUM(image_blob IS NOT NULL) AS with_blob, SUM(image_blob IS NULL) AS missing_blob FROM products'
    );
    console.log(`Selesai! Berhasil update ${updated} produk.`);
    console.log('STATUS AKHIR:', stats);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Gagal:', err.message);
  process.exit(1);
});
