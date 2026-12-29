export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.LITEAPI_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Environment variable LITEAPI_KEY belum diisi di Vercel." });
  }

  const {
    cityName = "Yogyakarta",
    countryCode = "ID",
    checkin = "2027-01-15",
    checkout = "2027-01-16",
    adults = 2,
    margin = 10
  } = req.body || {};

  const API_HOST = "api.liteapi.travel";
  const headers = {
    "X-API-Key": apiKey,
    "accept": "application/json",
    "content-type": "application/json"
  };

  try {
    // 1. Ambil metadata hotel (nama, alamat, foto)
    const metaUrl = new URL(`https://${API_HOST}/v3.0/data/hotels`);
    metaUrl.searchParams.set("countryCode", countryCode);
    metaUrl.searchParams.set("cityName", cityName);
    metaUrl.searchParams.set("limit", "15");

    const metaResp = await fetch(metaUrl.toString(), { headers });
    const metaJson = await metaResp.json();

    const hotelMap = {};
    for (const h of metaJson.data || []) {
      hotelMap[h.id] = {
        name: h.name || h.id,
        address: h.address || "",
        stars: h.starRating || 0,
        photo: h.main_photo || ""
      };
    }

    // 2. Ambil tarif kamar & hitung markup komisi
    const ratesResp = await fetch(`https://${API_HOST}/v3.0/hotels/rates`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        countryCode,
        cityName,
        checkin,
        checkout,
        currency: "IDR",
        guestNationality: "ID",
        occupancies: [{ adults: Number(adults), children: [] }],
        margin: Number(margin)
      })
    });

    const ratesJson = await ratesResp.json();
    if (!ratesResp.ok) {
      return res.status(ratesResp.status).json({ error: ratesJson });
    }

    const hotels = [];
    for (const item of ratesJson.data || []) {
      const hid = item.hotelId;
      const roomType = (item.roomTypes || [])[0];
      const rate = (roomType?.rates || [])[0];
      const totalInfo = (rate?.retailRate?.total || [])[0];

      if (!roomType?.offerId || !totalInfo?.amount) continue;

      const info = hotelMap[hid] || {
        name: `Hotel (${hid})`,
        address: cityName,
        stars: 0,
        photo: ""
      };

      hotels.push({
        hotelId: hid,
        name: info.name,
        address: info.address,
        stars: info.stars,
        photo: info.photo,
        roomName: rate.name || "Standard Room",
        boardName: rate.boardName || "Room Only",
        offerId: roomType.offerId,
        amount: totalInfo.amount,
        currency: totalInfo.currency || "IDR"
      });
    }

    return res.status(200).json({ hotels });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
