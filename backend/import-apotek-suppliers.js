import path from 'path';
import { fileURLToPath } from 'url';
import XLSX from 'xlsx';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

async function main() {
  const excelPath = path.join(__dirname, '..', 'Master_Supplier_Apotek_Real.xlsx');
  const wb = XLSX.readFile(excelPath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  const headerIdx = rawRows.findIndex((row) =>
    row.some((cell) => String(cell).trim().toLowerCase() === 'kode supplier')
  );
  if (headerIdx === -1) {
    throw new Error('Header "Kode Supplier" tidak ditemukan di file Excel');
  }
  const rows = XLSX.utils.sheet_to_json(ws, { range: headerIdx, defval: '' });

  const validRows = rows.filter((r) => String(r['Kode Supplier'] || '').trim() !== '');
  console.log(`Membaca ${validRows.length} data supplier dari ${path.basename(excelPath)}...`);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'e_commerce',
  });

  try {
    let imported = 0;
    for (const r of validRows) {
      const code = String(r['Kode Supplier']).trim().toUpperCase();
      const name = String(r['Nama Supplier / Perusahaan'] || '').trim();
      const category = String(r['Kategori Utama'] || '').trim();
      const role = String(r['Jenis / Peran Usaha'] || '').trim();
      const address = String(r['Alamat Kantor / Gudang'] || '').trim();
      const city = String(r['Wilayah / Kota'] || '').trim();
      const phone = String(r['Telepon'] || '').trim();
      const email = String(r['Email / Kontak'] || '').trim();
      const top = String(r['Termin Bayar (TOP)'] || '').trim();
      const statusRaw = String(r['Status'] || 'Aktif').trim();
      const status = statusRaw.toLowerCase() === 'nonaktif' ? 'Nonaktif' : 'Aktif';

      const contactPerson = [role, category].filter(Boolean).join(' • ').slice(0, 120) || 'PIC Sales';
      const fullAddress = top ? `${address} (${top})` : address;

      await conn.query(
        `INSERT INTO suppliers
          (code, name, contact_person, phone, email, city, address, tax_percent, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          name = VALUES(name),
          contact_person = VALUES(contact_person),
          phone = VALUES(phone),
          email = VALUES(email),
          city = VALUES(city),
          address = VALUES(address),
          status = VALUES(status)`,
        [code, name, contactPerson, phone, email, city, fullAddress, 11.0, status]
      );
      imported++;
    }

    const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM suppliers');
    console.log(`Berhasil import/update ${imported} supplier. Total supplier di MySQL sekarang: ${total}`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Import gagal:', err.message);
  process.exit(1);
});
