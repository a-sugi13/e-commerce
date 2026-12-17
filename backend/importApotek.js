import XLSX from 'xlsx';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

function slugCode(text, maxLen = 12) {
  return String(text || 'GEN')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, maxLen) || 'GEN';
}

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'e_commerce',
  });

  // 1. Alter products table for Apotek columns
  const [pCols] = await conn.query('SHOW COLUMNS FROM products');
  const pNames = pCols.map((c) => c.Field);
  const addProdCols = [
    ['barcode', 'ALTER TABLE products ADD COLUMN barcode VARCHAR(50) NULL AFTER sku'],
    ['active_ingredient', 'ALTER TABLE products ADD COLUMN active_ingredient VARCHAR(255) NULL AFTER name'],
    ['drug_class', 'ALTER TABLE products ADD COLUMN drug_class VARCHAR(100) NULL AFTER active_ingredient'],
    ['manufacturer', 'ALTER TABLE products ADD COLUMN manufacturer VARCHAR(150) NULL AFTER drug_class'],
    ['purchase_unit_id', 'ALTER TABLE products ADD COLUMN purchase_unit_id INT NULL AFTER unit_id'],
    ['conversion_qty', 'ALTER TABLE products ADD COLUMN conversion_qty INT NOT NULL DEFAULT 1 AFTER purchase_unit_id'],
    ['rack_location', 'ALTER TABLE products ADD COLUMN rack_location VARCHAR(50) NULL AFTER conversion_qty'],
    ['is_ppn', 'ALTER TABLE products ADD COLUMN is_ppn TINYINT(1) NOT NULL DEFAULT 1 AFTER rack_location'],
  ];
  for (const [col, sql] of addProdCols) {
    if (!pNames.includes(col)) {
      await conn.query(sql);
    }
  }

  // 2. Alter productsdetail table for buy_price
  const [pdCols] = await conn.query('SHOW COLUMNS FROM productsdetail');
  const pdNames = pdCols.map((c) => c.Field);
  if (!pdNames.includes('buy_price')) {
    await conn.query('ALTER TABLE productsdetail ADD COLUMN buy_price BIGINT NOT NULL DEFAULT 0 AFTER product_id');
  }

  // 3. Read Excel
  const wb = XLSX.readFile('../Master_Barang_Apotek_Lengkap_200Plus.xlsx');
  const ws = wb.Sheets['Master Barang'] || wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

  // Find header row containing "Kode Barang (SKU)"
  const headerIdx = rawRows.findIndex((r) => r.some((cell) => String(cell).includes('Kode Barang')));
  if (headerIdx === -1) throw new Error('Header row tidak ditemukan di file Excel');

  const dataRows = rawRows.slice(headerIdx + 1).filter((r) => r[1] && String(r[1]).trim() !== '');

  // Cache maps
  const [existingGroups] = await conn.query('SELECT id, code, name FROM item_groups');
  const groupByName = new Map(existingGroups.map((g) => [g.name.toLowerCase(), g.id]));

  const [existingSubs] = await conn.query('SELECT id, group_id, code, name FROM item_subgroups');
  const subByKey = new Map(existingSubs.map((s) => [`${s.group_id}|${s.name.toLowerCase()}`, s.id]));

  const [existingUnits] = await conn.query('SELECT id, code, name FROM units');
  const unitByCode = new Map(existingUnits.map((u) => [u.code.toUpperCase(), u.id]));

  let imported = 0;

  for (const r of dataRows) {
    const sku = String(r[1]).trim().toUpperCase();
    const barcode = String(r[2] || '').trim() || null;
    const groupName = String(r[3] || 'Obat-obatan').trim();
    const subName = String(r[4] || 'Umum').trim();
    const name = String(r[5] || '').trim();
    const activeIngredient = String(r[6] || '').trim() || null;
    const drugClass = String(r[7] || '').trim() || null;
    const manufacturer = String(r[8] || '').trim() || null;
    const buyUnitRaw = String(r[9] || 'BOX').trim();
    const sellUnitRaw = String(r[10] || 'PCS').trim();
    const conversionQty = Math.max(Number(r[11]) || 1, 1);
    const buyPriceSellUnit = Math.round(Number(r[13]) || 0);
    const sellPrice = Math.round(Number(r[15]) || 0);
    const rackLocation = String(r[17] || '').trim() || null;
    const minStock = Math.max(Number(r[18]) || 10, 0);
    const isPpn = String(r[19] || 'Ya').trim().toLowerCase() === 'ya' ? 1 : 0;

    if (!sku || !name) continue;

    // Ensure Group
    let groupId = groupByName.get(groupName.toLowerCase());
    if (!groupId) {
      const gCode = slugCode(groupName, 8);
      const [gRes] = await conn.query(
        'INSERT INTO item_groups (code, name, description, status) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
        [gCode, groupName, `Kelompok ${groupName} Apotek`, 'Aktif']
      );
      groupId = gRes.insertId;
      groupByName.set(groupName.toLowerCase(), groupId);
    }

    // Ensure Subgroup
    const subKey = `${groupId}|${subName.toLowerCase()}`;
    let subgroupId = subByKey.get(subKey);
    if (!subgroupId) {
      const sCode = `${slugCode(groupName, 3)}-${slugCode(subName, 6)}`;
      const [sRes] = await conn.query(
        'INSERT INTO item_subgroups (group_id, code, name, description, status) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
        [groupId, sCode, subName, `Sub kelompok ${subName}`, 'Aktif']
      );
      subgroupId = sRes.insertId;
      subByKey.set(subKey, subgroupId);
    }

    // Ensure Buy Unit & Sell Unit
    const ensureUnit = async (raw) => {
      const code = slugCode(raw, 10);
      let id = unitByCode.get(code);
      if (!id) {
        const [uRes] = await conn.query(
          'INSERT INTO units (code, name, description, status) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
          [code, raw, `Satuan ${raw}`, 'Aktif']
        );
        id = uRes.insertId;
        unitByCode.set(code, id);
      }
      return id;
    };

    const purchaseUnitId = await ensureUnit(buyUnitRaw);
    const sellUnitId = await ensureUnit(sellUnitRaw);

    // Ensure Unit Conversion if buy != sell
    if (purchaseUnitId !== sellUnitId && conversionQty > 1) {
      await conn.query(
        'INSERT IGNORE INTO unit_conversions (from_unit_id, to_unit_id, conversion_factor, notes, status) VALUES (?, ?, ?, ?, ?)',
        [purchaseUnitId, sellUnitId, conversionQty, `1 ${buyUnitRaw} = ${conversionQty} ${sellUnitRaw}`, 'Aktif']
      );
    }

    // Upsert product
    const [pRes] = await conn.query(
      `INSERT INTO products
        (sku, barcode, name, active_ingredient, drug_class, manufacturer, category, group_id, subgroup_id, unit_id, purchase_unit_id, conversion_qty, rack_location, is_ppn)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        barcode = VALUES(barcode),
        name = VALUES(name),
        active_ingredient = VALUES(active_ingredient),
        drug_class = VALUES(drug_class),
        manufacturer = VALUES(manufacturer),
        category = VALUES(category),
        group_id = VALUES(group_id),
        subgroup_id = VALUES(subgroup_id),
        unit_id = VALUES(unit_id),
        purchase_unit_id = VALUES(purchase_unit_id),
        conversion_qty = VALUES(conversion_qty),
        rack_location = VALUES(rack_location),
        is_ppn = VALUES(is_ppn),
        id = LAST_INSERT_ID(id)`,
      [
        sku,
        barcode,
        name,
        activeIngredient,
        drugClass,
        manufacturer,
        groupName,
        groupId,
        subgroupId,
        sellUnitId,
        purchaseUnitId,
        conversionQty,
        rackLocation,
        isPpn,
      ]
    );

    const productId = pRes.insertId;
    const initialStock = Math.max(minStock * 2, 25);
    const maxStock = Math.max(minStock * 5, 100);

    await conn.query(
      `INSERT INTO productsdetail (product_id, buy_price, price, stock, min_stock, max_stock)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        buy_price = VALUES(buy_price),
        price = VALUES(price),
        min_stock = VALUES(min_stock),
        max_stock = VALUES(max_stock)`,
      [productId, buyPriceSellUnit, sellPrice, initialStock, minStock, maxStock]
    );

    imported++;
  }

  const [[pCnt]] = await conn.query('SELECT COUNT(*) AS cnt FROM products');
  const [[gCnt]] = await conn.query('SELECT COUNT(*) AS cnt FROM item_groups');
  const [[sCnt]] = await conn.query('SELECT COUNT(*) AS cnt FROM item_subgroups');
  const [[uCnt]] = await conn.query('SELECT COUNT(*) AS cnt FROM units');

  console.log(
    `IMPORT_DONE: ${imported} items | TOTAL_PRODUCTS: ${pCnt.cnt} | GROUPS: ${gCnt.cnt} | SUBGROUPS: ${sCnt.cnt} | UNITS: ${uCnt.cnt}`
  );
  await conn.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
