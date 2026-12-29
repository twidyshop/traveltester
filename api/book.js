export default async function handler(req, res) {
  const apiKey = process.env.LITEAPI_KEY;
  const {
    pid: prebookId,
    tid: transactionId,
    fn: firstName = "Budi",
    ln: lastName = "Santoso",
    email = "budi@contoh.id"
  } = req.query || {};

  if (!prebookId || !transactionId) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(400).send("<h3>Parameter transaksi tidak lengkap.</h3><a href='/'>Kembali</a>");
  }

  const BOOK_HOST = "book.liteapi.travel";

  try {
    const resp = await fetch(`https://${BOOK_HOST}/v3.0/rates/book`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "accept": "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        prebookId,
        holder: { firstName, lastName, email },
        payment: {
          method: "TRANSACTION_ID",
          transactionId
        },
        guests: [
          {
            occupancyNumber: 1,
            firstName,
            lastName,
            email
          }
        ]
      })
    });

    const data = await resp.json();
    res.setHeader("Content-Type", "text/html; charset=utf-8");

    if (resp.ok && data.data) {
      const info = data.data;
      const hotelName = info.hotel?.name || "-";
      return res.status(200).send(`
        <!DOCTYPE html>
        <html lang="id">
        <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Voucher Hotel Terbit</title></head>
        <body style="font-family:system-ui,sans-serif;max-width:600px;margin:40px auto;padding:20px;border:1px solid #e5e7eb;border-radius:12px;">
          <h2 style="color:#16a34a;">✅ Booking Berhasil Dikonfirmasi!</h2>
          <p><strong>Status:</strong> ${info.status}</p>
          <p><strong>Booking ID:</strong> ${info.bookingId}</p>
          <p><strong>Kode Konfirmasi Hotel:</strong> ${info.hotelConfirmationCode || "Terlampir di sistem"}</p>
          <p><strong>Nama Hotel:</strong> ${hotelName}</p>
          <p><strong>Tamu:</strong> ${firstName} ${lastName} (${email})</p>
          <hr style="margin:20px 0;">
          <a href="/" style="display:inline-block;padding:10px 16px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;">Cari Hotel Lagi</a>
        </body>
        </html>
      `);
    }

    return res.status(resp.status).send(`<h3>Gagal Finalisasi Booking</h3><pre>${JSON.stringify(data, null, 2)}</pre><a href='/'>Kembali</a>`);
  } catch (err) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(500).send(`<h3>Terjadi Kesalahan</h3><pre>${err.message}</pre><a href='/'>Kembali</a>`);
  }
}
