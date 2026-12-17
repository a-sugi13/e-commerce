import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function searchImageUrls(query) {
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(query)}&first=1&count=8`;
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) return [];
  const html = await res.text();
  return [...html.matchAll(/murl&quot;:&quot;(https?:\/\/[^&]+)/g)].map((m) => m[1]);
}

async function downloadValidImage(urls) {
  for (const imgUrl of urls.slice(0, 6)) {
    try {
      const res = await fetch(imgUrl, {
        headers: { 'User-Agent': UA },
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/')) continue;
      if (contentType.includes('svg')) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2000 || buf.length > 3 * 1024 * 1024) continue;
      return { url: imgUrl, buffer: buf, mime: contentType.split(';')[0] };
    } catch {
      // try next candidate
    }
  }
  return null;
}

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'e_commerce',
    connectionLimit: 8,
  });

  try {
    const [products] = await pool.query(
      `SELECT id, sku, name FROM products
       WHERE image LIKE '%unsplash.com%' OR image_blob IS NULL
       ORDER BY id ASC`
    );

    console.log(`Mencari gambar berdasarkan nama produk untuk ${products.length} produk...`);

    let updated = 0;
    let failed = 0;
    let processed = 0;
    const CONCURRENCY = 2;
    let cursor = 0;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    async function worker() {
      while (cursor < products.length) {
        const idx = cursor++;
        const p = products[idx];
        await sleep(350);
        try {
          let urls = await searchImageUrls(`${p.name} produk apotek`);
          if (!urls.length) {
            urls = await searchImageUrls(p.name);
          }
          const img = await downloadValidImage(urls);
          if (img) {
            await pool.query(
              'UPDATE products SET image = ?, image_blob = ?, image_mime = ? WHERE id = ?',
              [img.url, img.buffer, img.mime, p.id]
            );
            updated++;
          } else {
            failed++;
          }
        } catch {
          failed++;
        }
        processed++;
        if (processed % 25 === 0 || processed === products.length) {
          console.log(
            `Progress: ${processed}/${products.length} (Berhasil: ${updated}, Gagal/Fallback: ${failed})`
          );
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

    const [[stats]] = await pool.query(
      "SELECT COUNT(*) AS total, SUM(image_blob IS NOT NULL) AS with_blob, SUM(image NOT LIKE '%unsplash.com%' AND image_blob IS NOT NULL) AS specific_img FROM products"
    );
    console.log('SELESAI! Ringkasan akhir:', stats);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
