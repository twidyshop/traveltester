export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.LITEAPI_KEY;
  const { offerId } = req.body || {};
  const BOOK_HOST = "book.liteapi.travel";

  try {
    const resp = await fetch(`https://${BOOK_HOST}/v3.0/rates/prebook`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "accept": "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        offerId,
        usePaymentSdk: true
      })
    });

    const data = await resp.json();
    return res.status(resp.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
