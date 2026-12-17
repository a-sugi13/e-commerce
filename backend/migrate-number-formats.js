import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'e_commerce',
});

try {
  const [cols] = await conn.query('SHOW COLUMNS FROM number_formats');
  const names = cols.map((x) => x.Field);
  if (!names.includes('include_branch')) {
    await conn.query(
      'ALTER TABLE number_formats ADD COLUMN include_branch TINYINT(1) NOT NULL DEFAULT 0 AFTER prefix'
    );
  }
  if (!names.includes('seq_separator')) {
    await conn.query(
      "ALTER TABLE number_formats ADD COLUMN seq_separator VARCHAR(5) NOT NULL DEFAULT '-' AFTER separator_char"
    );
  }
  if (!names.includes('date_format')) {
    await conn.query(
      "ALTER TABLE number_formats ADD COLUMN date_format VARCHAR(20) NOT NULL DEFAULT 'YYYY' AFTER include_month"
    );
  }

  await conn.query(
    `UPDATE number_formats
     SET seq_separator = separator_char,
         date_format = CASE
           WHEN include_year = 1 AND include_month = 1 THEN 'YYYY/MM'
           WHEN include_year = 1 THEN 'YYYY'
           ELSE 'NONE'
         END`
  );

  // Set PR to PR/JKT/202612-00001
  await conn.query(
    `UPDATE number_formats
     SET prefix = 'PR',
         include_branch = 1,
         separator_char = '/',
         seq_separator = '-',
         include_year = 1,
         include_month = 1,
         date_format = 'YYYYMM',
         digit_length = 5
     WHERE doc_type = 'PR'`
  );

  const [rows] = await conn.query(
    'SELECT doc_type, prefix, include_branch, separator_char, seq_separator, date_format, digit_length FROM number_formats'
  );
  console.log('Migrasi number_formats selesai:', rows);
} finally {
  await conn.end();
}
