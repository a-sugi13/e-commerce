import { formatDate } from './formatDate';

const PRIORITY_LABELS = {
  N: 'Normal',
  R: 'Rutin',
  U: 'Urgent',
};

function fmtDec(val) {
  return Number(val || 0).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function printPurchaseRequest(pr, products = [], currentUser = null) {
  const prodMap = new Map(products.map((p) => [Number(p.id), p]));
  const branchLabel = currentUser?.org_name
    ? `${currentUser.org_code ? `${currentUser.org_code} - ` : ''}${currentUser.org_name}`
    : 'NFJKT - APOTEK NISA FARMA JAKARTA';
  const reqDateStr = pr.request_date ? formatDate(pr.request_date, 'dd MMM yyyy') : '-';
  const priorityLabel = PRIORITY_LABELS[pr.priority || 'N'] || 'Normal';
  const approverName = currentUser?.name || 'Administrator';

  const rowsHtml = (pr.items || [])
    .map((item, idx) => {
      const prod = prodMap.get(Number(item.product_id));
      const qty = Number(item.qty) || 0;
      const unitCode = item.unit_code || prod?.unit_code || 'UNIT';
      const unitPrice =
        Number(prod?.buy_price) > 0 ? Number(prod.buy_price) : Number(prod?.price) || 0;
      const total = qty * unitPrice;
      const stockPos = prod ? Number(prod.stock || 0) : 0;
      const sku = item.product_sku || prod?.sku || '';
      const name = item.product_name || prod?.name || '-';
      const note = item.notes || '-';

      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td>${sku ? `${sku} - ` : ''}${name}</td>
          <td class="right">${fmtDec(qty)}</td>
          <td class="center">${unitCode}</td>
          <td class="right">${fmtDec(unitPrice)}</td>
          <td class="right">${fmtDec(total)}</td>
          <td class="center">${reqDateStr}</td>
          <td class="center">${stockPos}</td>
          <td>${note}</td>
        </tr>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>PR - ${pr.pr_number}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #111; }
    body { margin: 0; padding: 0; width: 100%; font-size: 10px; }
    .top-bar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
    .company { font-weight: 700; font-size: 10.5px; line-height: 1.4; text-transform: uppercase; }
    .page-no { font-size: 9.5px; color: #333; }
    .title { text-align: center; font-weight: 700; font-size: 14px; letter-spacing: 0.4px; margin: 4px 0 10px; line-height: 1.3; }
    .meta-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 10px; line-height: 1.45; }
    .meta-right table { border-collapse: collapse; }
    .meta-right td { padding: 1px 4px; border: none; }
    .meta-right td.lbl { font-weight: 700; width: 85px; }
    table.items { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 9px; table-layout: fixed; word-wrap: break-word; }
    table.items th, table.items td { border: 1px solid #222; padding: 4px 4px; vertical-align: middle; }
    table.items th { background: #efefef; font-weight: 700; text-align: center; font-size: 8.5px; }
    td.center { text-align: center; }
    td.right { text-align: right; font-variant-numeric: tabular-nums; }
    .signatures { display: flex; justify-content: space-between; margin-top: 22px; text-align: center; font-size: 10px; }
    .sig-box { width: 31%; }
    .sig-space { height: 48px; }
    .sig-date { font-size: 9.5px; color: #444; margin-bottom: 3px; }
    .sig-name { font-weight: 700; }
    .nb { margin-top: 16px; font-size: 8.5px; line-height: 1.4; }
    .nb strong { font-weight: 700; }
  </style>
</head>
<body>
  <div class="top-bar">
    <div class="company">
      PT. NISA FARMA GROUP<br/>
      ${branchLabel}
    </div>
    <div class="page-no">Halaman : 1 of 1</div>
  </div>

  <div class="title">
    PERMINTAAN PEMBELIAN<br/>
    (PURCHASE REQUISITION)
  </div>

  <div class="meta-row">
    <div>
      <strong>Kepada:</strong><br/>
      Yth. Bagian Pembelian<br/>
      Mohon dibelikan barang-barang sebagai berikut
    </div>
    <div class="meta-right">
      <table>
        <tr><td class="lbl">NOMOR</td><td>: ${pr.pr_number}</td></tr>
        <tr><td class="lbl">TANGGAL</td><td>: ${reqDateStr}</td></tr>
        <tr><td class="lbl">PRIORITAS</td><td>: ${pr.priority || 'N'} (${priorityLabel})</td></tr>
        <tr><td class="lbl">UNIT / DEPT</td><td>: ${pr.department || 'Gudang'}</td></tr>
      </table>
    </div>
  </div>

  <table class="items">
    <thead>
      <tr>
        <th style="width: 34px;">NO.</th>
        <th>BARANG<br/>NAMA/SPESIFIKASI/MERK/TIPE</th>
        <th style="width: 58px;">QTY</th>
        <th style="width: 55px;">UNIT</th>
        <th style="width: 85px;">HARGA<br/>SATUAN</th>
        <th style="width: 95px;">TOTAL</th>
        <th style="width: 85px;">TANGGAL<br/>DIBUTUHKAN</th>
        <th style="width: 85px;">POSISI<br/>PERSEDIAAN<br/>(Stock Position)</th>
        <th style="width: 140px;">KETERANGAN</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="signatures">
    <div class="sig-box">
      <div>Dibuat oleh,</div>
      <div>${pr.department || 'Kepala Gudang'}</div>
      <div class="sig-space"></div>
      <div class="sig-date">${reqDateStr}</div>
      <div class="sig-name">${pr.requested_by || '-'}</div>
    </div>
    <div class="sig-box">
      <div>Persetujuan 1</div>
      <div>Apoteker Penanggung Jawab (APJ)</div>
      <div class="sig-space"></div>
      <div class="sig-date">${pr.status === 'Disetujui' || pr.status === 'Selesai' ? reqDateStr : ''}</div>
      <div class="sig-name">${approverName}</div>
    </div>
    <div class="sig-box">
      <div>Persetujuan 2</div>
      <div>Pimpinan / Owner Apotek</div>
      <div class="sig-space"></div>
      <div class="sig-date">${pr.status === 'Disetujui' || pr.status === 'Selesai' ? reqDateStr : ''}</div>
      <div class="sig-name">_______________________</div>
    </div>
  </div>

  <div class="nb">
    <strong>NB:</strong> Bagian Pembelian akan mengembalikan atau tidak memproses PR ini jika (Purchasing Dept. will return or not process this PR if) :<br/>
    - Spesifikasi barang yang diminta tidak jelas / lengkap (Specification of items does not clear / completed)<br/>
    - Posisi Persediaan barang yang diminta tidak jelas / lengkap (Stock position of goods not clear / completed)
  </div>

  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1100,height=750');
  if (!win) {
    alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak PR.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
