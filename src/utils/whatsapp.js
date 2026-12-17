export function formatIndoPhone(phone = '') {
  const digits = String(phone).replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function openWhatsApp(phone, message) {
  const waNumber = formatIndoPhone(phone);
  if (!waNumber) return false;
  const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export function buildMemberVerifiedMessage(customer) {
  const loginUrl = `${window.location.origin}/member/login`;
  const code = customer.member_code || customer.code || '-';
  return (
    `Halo Bapak/Ibu *${customer.name}*,\n\n` +
    `Selamat! Akun Member Apotek Anda dengan kode *${code}* sudah *TERVERIFIKASI* oleh Admin.\n\n` +
    `Silakan login menggunakan No. HP Anda di:\n${loginUrl}\n\n` +
    `Terima kasih telah menjadi member kami.`
  );
}

export function buildMemberRejectedMessage(customer) {
  return (
    `Halo Bapak/Ibu *${customer.name}*,\n\n` +
    `Mohon maaf, pendaftaran akun Member Apotek Anda belum dapat kami setujui saat ini. ` +
    `Silakan hubungi Admin Apotek untuk informasi lebih lanjut.`
  );
}

export function buildOrderStatusMessage(order) {
  const statusInfo = {
    'Menunggu Konfirmasi': 'sedang menunggu konfirmasi dari tim Apotek',
    Diproses: 'sedang *DIPROSES & DISIAPKAN* oleh tim Apotek',
    Selesai: 'telah *SELESAI*. Terima kasih atas kepercayaan Anda!',
    Dibatalkan: 'telah *DIBATALKAN*. Hubungi kami jika ada pertanyaan.',
  };
  return (
    `Halo Bapak/Ibu *${order.customer_name}*,\n\n` +
    `Update Pesanan Apotek *${order.order_number}*:\n` +
    `Status: ${statusInfo[order.status] || order.status}\n` +
    `Metode: ${order.delivery_method}\n` +
    `Total: Rp ${Number(order.total_amount || 0).toLocaleString('id-ID')}\n\n` +
    `Terima kasih.`
  );
}
